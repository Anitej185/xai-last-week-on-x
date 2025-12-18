import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  
  // Check for demo mode session
  const demoUser = cookieStore.get('demo_user')?.value;
  if (demoUser) {
    try {
      const user = JSON.parse(demoUser);
      return NextResponse.json(user);
    } catch (e) {
      console.error('Failed to parse demo user:', e);
    }
  }

  // Check for authenticated session (access token)
  const accessToken = cookieStore.get('x_access_token')?.value;
  
  if (!accessToken) {
    return NextResponse.json(
      { error: 'Not authenticated' },
      { status: 401 }
    );
  }

  try {
    // Fetch user data from X API
    const response = await fetch('https://api.x.com/2/users/me?user.fields=profile_image_url', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user data from X API');
    }

    const data = await response.json();
    
    return NextResponse.json({
      username: data.data.username,
      displayName: data.data.name,
      profileImage: data.data.profile_image_url,
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user data' },
      { status: 500 }
    );
  }
}

