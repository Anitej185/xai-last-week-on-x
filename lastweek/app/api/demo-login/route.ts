import { NextResponse } from 'next/server';

export async function POST() {
  const demoUser = {
    username: 'demo_user',
    displayName: 'Demo User',
  };

  const response = NextResponse.json({ success: true });

  // Set demo user cookie
  response.cookies.set('demo_user', JSON.stringify(demoUser), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 24 * 60 * 60, // 24 hours
  });

  return response;
}

