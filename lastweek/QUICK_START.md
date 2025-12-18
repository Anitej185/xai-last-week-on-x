# Quick Start Guide 🚀

Get up and running with Last Week on X in 5 minutes!

## Option 1: Demo Mode (No Setup Required)

The fastest way to try the app:

```bash
cd lastweek
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click "Continue with X" to use demo mode!

## Option 2: Full Setup with X OAuth

### Step 1: Get X API Credentials

1. Go to [X Developer Portal](https://developer.x.com/en/portal/dashboard)
2. Click "Create Project" → "Create App"
3. Go to your app settings
4. Find "User authentication settings" → Click "Set up"
5. Configure OAuth 2.0:
   - **App permissions**: Read
   - **Type of App**: Web App
   - **Callback URL**: `http://localhost:3000/api/callback`
   - **Website URL**: `http://localhost:3000`
6. Save and copy your **Client ID**

### Step 2: Configure Environment

Create `.env.local` in the `lastweek` folder:

```env
X_CLIENT_ID=your_client_id_here
X_REDIRECT_URI=http://localhost:3000/api/callback
X_SCOPES=tweet.read users.read offline.access
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

### Step 3: Run the App

```bash
cd lastweek
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and log in with your X account!

## Project Structure at a Glance

```
lastweek/
├── app/
│   ├── page.tsx              # 🏠 Landing page (/)
│   ├── podcast/
│   │   └── page.tsx          # 🎙️ Podcast page (/podcast)
│   └── api/                  # 🔌 API endpoints
│       ├── login/            # Start OAuth
│       ├── callback/         # OAuth callback
│       ├── user/             # Get user info
│       └── generate-podcast/ # Generate podcast
├── globals.css               # 🎨 All styles
└── layout.tsx                # 📄 Root layout
```

## How It Works

### 1. Landing Page (`/`)
- Beautiful animated background
- "Continue with X" button
- Automatically detects demo mode

### 2. Authentication
- OAuth 2.0 with PKCE (secure!)
- Tokens stored in httpOnly cookies
- Falls back to demo mode if not configured

### 3. Podcast Page (`/podcast`)
- Fetches your X timeline (placeholder for now)
- Generates podcast script
- Plays audio using browser TTS
- Can regenerate anytime

## Common Issues

### Port Already in Use

```bash
# Use a different port
npm run dev -- -p 3001
```

### OAuth Not Working

1. Check your Client ID is correct
2. Verify callback URL matches exactly: `http://localhost:3000/api/callback`
3. Make sure app permissions include "Read"

### Demo Mode Stuck

Clear cookies and refresh:
- Chrome: DevTools → Application → Cookies → Delete All
- Firefox: DevTools → Storage → Cookies → Delete All

## Next Steps

### Customize the App

1. **Change colors**: Edit CSS variables in `app/globals.css`
2. **Modify podcast content**: Edit `app/api/generate-podcast/route.ts`
3. **Add features**: Create new API routes or pages

### Add Real Functionality

1. **Fetch real tweets**: Use X API in `generate-podcast/route.ts`
2. **Add AI**: Integrate OpenAI or Anthropic for better content
3. **Better TTS**: Use ElevenLabs or OpenAI TTS API

### Deploy

```bash
# Deploy to Vercel (easiest)
npm i -g vercel
vercel

# Or build locally
npm run build
npm start
```

## Key Files to Know

| File | Purpose | When to Edit |
|------|---------|--------------|
| `app/page.tsx` | Landing page | Change login UI |
| `app/podcast/page.tsx` | Podcast page | Change podcast UI |
| `app/globals.css` | All styles | Change colors/fonts |
| `app/api/generate-podcast/route.ts` | Podcast logic | Add AI/real data |
| `.env.local` | Config | Add API keys |

## Useful Commands

```bash
# Development
npm run dev              # Start dev server
npm run build           # Build for production
npm start               # Start production server
npm run lint            # Check code quality

# Debugging
npm run dev -- --turbo  # Faster dev mode
```

## Getting Help

- 📖 Read [SETUP.md](./SETUP.md) for detailed setup
- 🏗️ Read [ARCHITECTURE.md](./ARCHITECTURE.md) for technical details
- 📝 Read [README.md](./README.md) for project overview
- 🔄 Read [../MIGRATION_SUMMARY.md](../MIGRATION_SUMMARY.md) for migration details

## Tips

### Development Tips

1. **Hot Reload**: Changes auto-refresh (no restart needed)
2. **TypeScript**: Hover over variables to see types
3. **Console**: Check browser console for errors
4. **Network Tab**: Debug API calls in DevTools

### Design Tips

1. **Blob Colors**: Edit `--blob-*` variables in CSS
2. **Fonts**: Change in `app/layout.tsx`
3. **Spacing**: Use `--space-*` variables
4. **Animations**: Edit keyframes in CSS

### Performance Tips

1. **Build Size**: Run `npm run build` to check
2. **Images**: Use Next.js `<Image>` component
3. **Fonts**: Already optimized with next/font

## What's Next?

Now that you're up and running:

1. ✅ Try demo mode
2. ✅ Set up X OAuth (optional)
3. ✅ Explore the code
4. 🔨 Start building!

Happy coding! 🎉

