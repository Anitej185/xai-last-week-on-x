import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
  // Clear all auth-related cookies
  const cookieStore = await cookies();
  
  cookieStore.delete('x_access_token');
  cookieStore.delete('x_refresh_token');
  cookieStore.delete('x_code_verifier');
  cookieStore.delete('x_state');
  
  // Redirect to the homepage
  return NextResponse.redirect(new URL('/', process.env.NEXTAUTH_URL || 'http://localhost:3000'));
}
