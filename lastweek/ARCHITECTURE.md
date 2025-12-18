# Architecture Overview

## Application Structure

```
lastweek/
│
├── app/                          # Next.js App Router
│   ├── layout.tsx               # Root layout (fonts, metadata)
│   ├── page.tsx                 # Landing/Login page (/)
│   ├── globals.css              # Global styles
│   │
│   ├── podcast/                 # Podcast feature
│   │   └── page.tsx            # Podcast page (/podcast)
│   │
│   └── api/                     # API Routes
│       ├── login/
│       │   └── route.ts        # GET /api/login - Start OAuth
│       ├── callback/
│       │   └── route.ts        # GET /api/callback - OAuth callback
│       ├── logout/
│       │   └── route.ts        # GET /api/logout - Clear session
│       ├── user/
│       │   └── route.ts        # GET /api/user - Get user info
│       ├── generate-podcast/
│       │   └── route.ts        # POST /api/generate-podcast
│       ├── demo-login/
│       │   └── route.ts        # POST /api/demo-login
│       └── demo-status/
│           └── route.ts        # GET /api/demo-status
│
├── public/                      # Static assets
│   ├── *.svg                   # Icons
│   └── favicon.ico
│
├── package.json                # Dependencies
├── tsconfig.json              # TypeScript config
├── next.config.ts             # Next.js config
├── README.md                  # Main documentation
├── SETUP.md                   # Setup instructions
└── ARCHITECTURE.md            # This file
```

## Page Routes

### `/` - Landing Page
- **File**: `app/page.tsx`
- **Type**: Client Component
- **Purpose**: Login/landing page with OAuth button
- **Features**:
  - Animated blob background
  - Feature showcase
  - OAuth login button
  - Demo mode support
  - Mouse parallax effects

### `/podcast` - Podcast Generation
- **File**: `app/podcast/page.tsx`
- **Type**: Client Component
- **Purpose**: Generate and play podcast
- **Features**:
  - User profile display
  - Podcast generation UI
  - Progress indicators
  - Text-to-speech playback
  - Regenerate functionality

## API Routes

### Authentication Flow

```
1. User clicks "Continue with X"
   ↓
2. GET /api/login
   - Generates PKCE challenge
   - Stores verifier in cookie
   - Redirects to X OAuth
   ↓
3. User authorizes on X
   ↓
4. GET /api/callback?code=...
   - Validates state
   - Exchanges code for token
   - Stores token in cookie
   - Redirects to /podcast
   ↓
5. User is authenticated
```

### Demo Mode Flow

```
1. No X credentials configured
   ↓
2. GET /api/demo-status
   - Returns { demoMode: true }
   ↓
3. POST /api/demo-login
   - Creates demo session
   - Sets demo cookie
   - Returns success
   ↓
4. Redirect to /podcast
```

### API Endpoints

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/api/login` | GET | No | Initiate OAuth flow |
| `/api/callback` | GET | No | Handle OAuth callback |
| `/api/logout` | GET | No | Clear session |
| `/api/user` | GET | Yes | Get user profile |
| `/api/generate-podcast` | POST | Yes | Generate podcast |
| `/api/demo-login` | POST | No | Demo login |
| `/api/demo-status` | GET | No | Check OAuth config |

## Data Flow

### User Authentication

```typescript
// Cookie-based authentication
cookies.set('x_access_token', token, {
  httpOnly: true,
  secure: true,
  maxAge: 7200
});

// Or demo mode
cookies.set('demo_user', JSON.stringify(user), {
  httpOnly: true,
  maxAge: 86400
});
```

### Podcast Generation

```
Client (page.tsx)
    ↓ POST /api/generate-podcast
API Route (route.ts)
    ↓ Get user from cookie
    ↓ Call generatePodcastContent()
    ↓ Return { text, audio }
Client
    ↓ Display text
    ↓ Play with Web Speech API
```

## State Management

### Client State (React Hooks)

```typescript
// app/page.tsx
const [demoMode, setDemoMode] = useState(false);
const [isLoading, setIsLoading] = useState(true);

// app/podcast/page.tsx
const [user, setUser] = useState<UserInfo | null>(null);
const [podcastText, setPodcastText] = useState('');
const [isGenerating, setIsGenerating] = useState(true);
const [isPlaying, setIsPlaying] = useState(false);
```

### Server State (Cookies)

```typescript
// Authentication
x_access_token: string
x_refresh_token: string
x_code_verifier: string (temporary)
x_oauth_state: string (temporary)

// Demo mode
demo_user: JSON string
```

## Styling Architecture

### CSS Variables (Design Tokens)

```css
:root {
  /* Colors */
  --bg-primary: #0a0a0f;
  --text-primary: #f8f8fc;
  --blob-violet: #845ef7;
  
  /* Spacing */
  --space-md: 1rem;
  --space-xl: 2rem;
  
  /* Typography */
  --font-body: 'Outfit', sans-serif;
  --font-display: 'Playfair Display', serif;
}
```

### Component Classes

- `.login-container` - Landing page wrapper
- `.login-card` - Login card with glassmorphism
- `.podcast-container` - Podcast page wrapper
- `.podcast-card` - Podcast content card
- `.blob-container` - Animated background
- `.particles` - Floating particles

## Security

### OAuth 2.0 with PKCE

```typescript
// Generate PKCE pair
const verifier = crypto.randomBytes(64).toString("base64url");
const challenge = crypto.createHash("sha256")
  .update(verifier)
  .digest("base64url");

// Store verifier securely
cookies.set('x_code_verifier', verifier, {
  httpOnly: true,
  secure: true
});
```

### Cookie Security

```typescript
{
  httpOnly: true,      // Not accessible via JavaScript
  secure: true,        // HTTPS only (production)
  sameSite: 'lax',    // CSRF protection
  path: '/',          // Available everywhere
  maxAge: 7200        // 2 hours
}
```

## Performance Optimizations

### Font Loading

```typescript
// app/layout.tsx
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});
```

### Code Splitting

- Automatic route-based splitting by Next.js
- Client components loaded on demand
- API routes are server-only

### Caching

- Static assets cached by Next.js
- API responses can be cached with `cache` option
- Font files cached by browser

## Browser APIs Used

### Web Speech API

```typescript
const utterance = new SpeechSynthesisUtterance(text);
utterance.voice = selectedVoice;
utterance.rate = 0.95;
window.speechSynthesis.speak(utterance);
```

### Fetch API

```typescript
const response = await fetch('/api/user');
const data = await response.json();
```

### Router API

```typescript
import { useRouter } from 'next/navigation';
const router = useRouter();
router.push('/podcast');
```

## Error Handling

### API Routes

```typescript
try {
  // ... operation
  return NextResponse.json({ success: true });
} catch (error) {
  console.error('Error:', error);
  return NextResponse.json(
    { error: 'Failed' },
    { status: 500 }
  );
}
```

### Client Components

```typescript
try {
  const response = await fetch('/api/endpoint');
  if (!response.ok) throw new Error('Failed');
  // ... handle success
} catch (error) {
  console.error('Error:', error);
  setError(true);
}
```

## Future Enhancements

### Database Integration

```typescript
// Potential structure
interface User {
  id: string;
  xUserId: string;
  accessToken: string;
  refreshToken: string;
  createdAt: Date;
}

interface Podcast {
  id: string;
  userId: string;
  content: string;
  audioUrl?: string;
  createdAt: Date;
}
```

### AI Integration

```typescript
// app/api/generate-podcast/route.ts
async function generateWithAI(tweets: Tweet[]) {
  const response = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      { role: "system", content: "Generate podcast script..." },
      { role: "user", content: JSON.stringify(tweets) }
    ]
  });
  return response.choices[0].message.content;
}
```

### Real-time Updates

```typescript
// Server-Sent Events or WebSockets
const eventSource = new EventSource('/api/podcast/stream');
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  updateProgress(data.progress);
};
```

## Development Workflow

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## Environment Variables

```env
# Required for OAuth
X_CLIENT_ID=xxx
X_REDIRECT_URI=http://localhost:3000/api/callback
X_SCOPES=tweet.read users.read offline.access

# Optional
NEXT_PUBLIC_BASE_URL=http://localhost:3000
NODE_ENV=development
```

## Deployment Considerations

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

### Environment Variables (Production)

- Set `NODE_ENV=production`
- Use HTTPS for `X_REDIRECT_URI`
- Enable `secure: true` for cookies
- Set proper `NEXT_PUBLIC_BASE_URL`

### Build Output

```
.next/
├── server/         # Server-side code
├── static/         # Static assets
└── cache/          # Build cache
```

---

This architecture provides a solid foundation for a modern, secure, and scalable web application while maintaining the beautiful design and user experience of the original implementation.

