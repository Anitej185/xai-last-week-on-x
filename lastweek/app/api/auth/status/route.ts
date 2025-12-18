import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const accessToken = req.cookies.get('x_access_token');
  
  return NextResponse.json({ 
    authenticated: !!accessToken?.value
  });
}
