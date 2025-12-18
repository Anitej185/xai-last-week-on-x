import { NextRequest, NextResponse } from "next/server";

const TOKEN_URL = "https://api.x.com/2/oauth2/token";

export async function GET(req: NextRequest) {
  const clientId = process.env.X_CLIENT_ID!;
  const redirectUri = process.env.X_REDIRECT_URI!;

  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const returnedState = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  if (!code) {
    return NextResponse.json(
      { error: "Missing ?code in callback URL" },
      { status: 400 }
    );
  }

  const cookies = req.cookies;
  const codeVerifier = cookies.get("x_code_verifier")?.value;
  const expectedState = cookies.get("x_oauth_state")?.value;

  if (!codeVerifier) {
    return NextResponse.json(
      { error: "Missing PKCE code_verifier (server restarted?)" },
      { status: 400 }
    );
  }

  if (!expectedState || expectedState !== returnedState) {
    return NextResponse.json(
      { error: "Invalid state parameter" },
      { status: 400 }
    );
  }

  const body = new URLSearchParams({
    code,
    grant_type: "authorization_code",
    client_id: clientId, // ✅ public client: in body
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
  });

  const resp = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      // ❌ DO NOT send Authorization for public client
    },
    body,
  });

  const text = await resp.text();
  console.log("Raw token response:", text);

  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    console.error("Non-JSON token response", resp.status, text);
    return NextResponse.json(
      { error: "Non-JSON token response from X", status: resp.status },
      { status: 500 }
    );
  }

  if (!resp.ok || !data.access_token) {
    console.error("Token error:", resp.status, data);
    return NextResponse.redirect(new URL("/?error=auth_failed", req.url));
  }

  const response = NextResponse.redirect(new URL("/", req.url));

  response.cookies.set("x_access_token", data.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: data.expires_in || 1296000,
    path: "/",
  });

  if (data.refresh_token) {
    response.cookies.set("x_refresh_token", data.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
  }

  if (data.token_type) {
    response.cookies.set("x_token_type", data.token_type, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
  }

  response.cookies.delete("x_code_verifier");
  response.cookies.delete("x_oauth_state");

  return response;
}
