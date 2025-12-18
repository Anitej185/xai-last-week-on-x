# Last Week on X - Setup Guide

## Environment Variables

Create a `.env.local` file in the `lastweek` directory with the following variables:

```env
# X (Twitter) OAuth 2.0 Configuration
# Get these from https://developer.x.com/en/portal/dashboard
X_CLIENT_ID=your_client_id_here
X_REDIRECT_URI=http://localhost:3000/api/callback
X_SCOPES=tweet.read users.read offline.access

# Next.js Configuration
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# Optional: Set to 'production' when deploying
NODE_ENV=development
```

## Getting X API Credentials

1. Go to [X Developer Portal](https://developer.x.com/en/portal/dashboard)
2. Create a new project and app
3. Enable OAuth 2.0
4. Add `http://localhost:3000/api/callback` to your callback URLs
5. Copy your Client ID and paste it into `.env.local`

## Running the Application

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000)

## Demo Mode

If you don't configure X OAuth credentials, the app will automatically run in demo mode with placeholder data.

## Project Structure

```
lastweek/
├── app/
│   ├── api/
│   │   ├── callback/       # OAuth callback handler
│   │   ├── login/          # OAuth login initiator
│   │   ├── logout/         # Logout handler
│   │   ├── user/           # Get user info
│   │   ├── generate-podcast/ # Generate podcast content
│   │   ├── demo-login/     # Demo mode login
│   │   └── demo-status/    # Check if OAuth is configured
│   ├── podcast/
│   │   └── page.tsx        # Podcast generation page
│   ├── page.tsx            # Landing/login page
│   ├── layout.tsx          # Root layout with fonts
│   └── globals.css         # Global styles
├── public/                 # Static assets
└── package.json
```

## Features

- 🎙️ AI-Powered podcast generation from your X timeline
- 🎧 Browser-based text-to-speech playback
- ⚡ Real-time generation with progress indicators
- 🔐 Secure OAuth 2.0 authentication with PKCE
- 🎨 Beautiful animated UI with blob backgrounds
- 📱 Fully responsive design

## Next Steps

To implement full functionality:

1. Implement actual Twitter timeline fetching in `app/api/generate-podcast/route.ts`
2. Integrate AI model for podcast script generation
3. Optional: Add server-side TTS for better voice quality
4. Optional: Store user sessions in a database

