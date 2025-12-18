import { NextResponse } from "next/server";
import crypto from "crypto";

// helper to generate PKCE pair
function generatePkcePair() {
  const verifier = crypto.randomBytes(64).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");
  return { verifier, challenge };
}

const AUTH_URL = "https://twitter.com/i/oauth2/authorize";

export async function GET() {
  const clientId = process.env.X_CLIENT_ID;
  const redirectUri = process.env.X_REDIRECT_URI;
  const scopes =
    process.env.X_SCOPES ?? "tweet.read tweet.write users.read offline.access";
  // console.log("redirect", redirectUri);
  // console.log("client", clientId);
  // return NextResponse.json({text: 'fuck'}, { status: 500});
  // Check if required environment variables are set
  if (!clientId || !redirectUri) {
    return NextResponse.json(
      { 
        error: "Missing X API credentials", 
        message: "Please set X_CLIENT_ID and X_REDIRECT_URI in your .env.local file. See README.md for setup instructions.",
        setup_url: "https://developer.x.com/en/portal/dashboard"
      }, 
      { status: 500 }
    );
  }

  const { verifier, challenge } = generatePkcePair();
  const state = crypto.randomUUID(); // CSRF

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: scopes,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });

  const url = `${AUTH_URL}?${params.toString()}`;

  const res = NextResponse.redirect(url);

  // store PKCE verifier + state in httpOnly cookies (MVP)
  res.cookies.set("x_code_verifier", verifier, {
    httpOnly: true,
    secure: false,
    path: "/",
  });
  res.cookies.set("x_oauth_state", state, {
    httpOnly: true,
    secure: false,
    path: "/",
  });
  console.log(params);

  return res;
}
