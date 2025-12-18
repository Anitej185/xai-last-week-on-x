import { NextResponse } from 'next/server';

export async function GET() {
  const configured = !!(process.env.X_CLIENT_ID && process.env.X_REDIRECT_URI);
  
  return NextResponse.json({
    oauthConfigured: configured,
    demoMode: !configured,
  });
}

