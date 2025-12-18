# Last Week on X

A Next.js application that analyzes your Twitter/X activity from the past week using the X API v2.

## Setup

### 1. X API Credentials

Before running the application, you need to set up X API credentials:

1. Go to [X Developer Portal](https://developer.x.com/en/portal/dashboard)
2. Create a new app or use an existing one
3. Get your OAuth 2.0 credentials:
   - Client ID
   - Client Secret
4. Set up your redirect URI in the X app settings to: `http://localhost:3000/api/callback`

### 2. Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```bash
# X API OAuth 2.0 Credentials
X_CLIENT_ID=your_client_id_here
X_CLIENT_SECRET=your_client_secret_here
X_REDIRECT_URI=http://localhost:3000/api/callback
X_SCOPES=tweet.read users.read offline.access
```

## Getting Started

First, install dependencies and run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
