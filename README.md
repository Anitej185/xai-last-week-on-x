# Last Week on X

**An AI-powered personalized podcast generator that transforms your Twitter/X feed into intelligent audio summaries**

Voice is the least used interface on X - despite being the most magical! The scariest part of voice interactions with X is the big blank search bar that stares back into the user's soul. If we could solve this "cold start" for Voice interactions, we could open door to exponential growth for User Active Seconds in Grok Voice mode.

We made Last Week on X to get users using Grok Voice mode instantly. When a user opens X, we imagine our helpful assistant Ara will walk the user through what they missed this Last Week on X.

<img width="3024" height="1708" alt="Screenshot 2025-12-07 at 12 23 09 PM (1)" src="https://github.com/user-attachments/assets/9c7b622c-35b1-42a2-abd7-e70396f35e13" />

## Demo

Watch the full demonstration: https://youtu.be/3fO7LZfJZIs

## Overview

Last Week on X generates a podcast from the last 7 days of your timeline posts, synthesizing this information into a lively & coherent podcast transcript. This transcript is then voiced by Ara to provide a personalized narration of the world events most interesting to you this week. The system uses advanced AI to cluster tweets into coherent themes and produce natural, conversational dialogue that solves the "cold start" problem for voice interactions on X.

## Key Features

### Authentication & Data Access
- **OAuth 2.0 with PKCE** implementation for secure Twitter/X API authentication
- **Chrome Extension** for seamless X.com integration
- Fetches user timeline data from the last 7 days
- Enriches tweets with author information and engagement metrics

### AI-Powered Analysis
- **Grok-4.1** model integration for sophisticated tweet analysis
- Semantic clustering of tweets into coherent themes
- Automatic detection of trending topics and narratives
- Matt Levine-inspired narrative style for engaging content

### Podcast Generation
- Converts analyzed content into natural, conversational podcast scripts
- Text-to-speech synthesis with customizable voice profiles
- Personalized addressing using user's display name
- 2,000-4,000+ word transcripts tailored to content depth

### Technical Architecture

#### Frontend (Next.js)
- Real-time status polling for audio generation
- Responsive UI with TailwindCSS styling
- Audio player with playback controls
- Demo mode for testing without authentication
- Browser-based TTS fallback support

#### Backend (Flask/Python)
- Asynchronous processing for long-running tasks
- Thread-based background job execution
- RESTful API endpoints for frontend communication
- Modular pipeline architecture

#### Chrome Extension
- Content script injection for X.com/Twitter.com
- Service worker for background processing
- Popup interface for quick access
- Secure storage integration

## Technical Stack

### Frontend
- **Framework**: Next.js 16.0.7 with React App Router
- **Runtime**: Bun
- **Language**: TypeScript
- **Styling**: TailwindCSS 4
- **UI Framework**: React 19.2.0

### Backend
- **Framework**: Flask with CORS support
- **AI Framework**: Amazon Strands SOP framework
- **Language**: Python 3.x
- **Package Manager**: UV

### APIs & Services
- **X/Twitter API v2** for timeline data
- **Tweepy** for Python X API integration
- **Grok (xAI)** for AI-powered content generation
- **Web Speech API** for browser-based TTS
- **OAuth 2.0** authorization code flow with PKCE

## Project Structure

```
conversational_extension_xai/
├── lastweek/                  # Next.js frontend application
│   ├── app/
│   │   ├── api/              # API routes for OAuth and data handling
│   │   │   ├── login/        # OAuth initiation
│   │   │   ├── callback/     # OAuth callback handler
│   │   │   ├── auth/         # Authentication verification
│   │   │   ├── tweets/       # Tweet fetching
│   │   │   └── generate-podcast/  # Podcast generation trigger
│   │   └── page.tsx          # Main application interface
│   └── package.json
├── chrome-extension/          # Browser extension for X integration
│   ├── manifest.json
│   ├── content.js
│   ├── background.js
│   └── popup.html
├── app.py                     # Flask backend server
├── xai_strands_runner.py     # AI pipeline orchestrator
├── strands_pipeline.py       # Tweet analysis pipeline
├── tts.py                    # Text-to-speech conversion
├── twitter_search.py         # Twitter API integration
├── utils.py                  # Utility functions
├── raw_sop.md               # Standard operating procedure for AI
├── xai_strands_sop.md       # Extended SOP with search capabilities
└── pyproject.toml           # Python dependencies
```

## Core Components

### Tweet Processing Pipeline
1. **Normalization**: Expands retweets, removes truncation, detects threads
2. **Clustering**: Groups tweets by semantic similarity and shared references
3. **Summarization**: Creates concise summaries for each theme cluster
4. **Deep-Dive Generation**: Produces detailed explanations with context
5. **Transcript Creation**: Synthesizes a natural, flowing podcast narrative

### Authentication Flow
1. User initiates login through frontend
2. PKCE challenge/verifier pair generated
3. Redirect to Twitter OAuth with state parameter
4. Callback validates state and exchanges code for token
5. Access token stored in secure httpOnly cookies
6. Token used for API requests to fetch timeline

### Content Generation Process
1. Frontend requests tweet fetch with access token
2. Backend retrieves user timeline (7 days)
3. Background thread initiated for processing
4. AI analyzes tweets and generates transcript
5. Text converted to speech audio
6. Frontend polls for completion status
7. Audio delivered when ready

## API Endpoints

### Frontend API Routes
- `GET /api/login` - Initiates OAuth flow
- `GET /api/callback` - Handles OAuth callback
- `GET /api/auth/check` - Verifies authentication status
- `GET /api/logout` - Clears authentication
- `GET /api/tweets` - Fetches user timeline
- `POST /api/generate-podcast` - Triggers podcast generation

### Backend Flask Routes
- `POST /fetch` - Fetches and processes timeline
- `GET /status` - Returns audio generation status
- `GET /mp3` - Delivers generated audio file

## Environment Variables & Security Setup

**IMPORTANT: This project now uses environment variables for all API keys and sensitive configuration.**

### Quick Setup
1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` with your actual API keys:
   ```bash
   # Required
   XAI_API_KEY=your_xai_api_key_here
   TWITTER_BEARER_TOKEN=your_twitter_bearer_token_here
   
   # Optional
   BASE_URL=https://api.x.ai/v1
   MP3_PATH=audio/ara_sample.mp3
   PORT=8001
   ```

### Frontend (.env.local)
```
X_CLIENT_ID=<your_client_id>
X_CLIENT_SECRET=<your_client_secret>
X_REDIRECT_URI=<callback_url>
X_SCOPES=tweet.read tweet.write users.read offline.access
```

### Backend Environment Variables
```
# Required API Keys
XAI_API_KEY=<your_xai_api_key>
TWITTER_BEARER_TOKEN=<your_twitter_bearer_token>

# Optional Configuration
BASE_URL=https://api.x.ai/v1
MP3_PATH=<audio_output_path>
PORT=8001
```

### Security Notes
- **Never commit API keys to version control**
- All sensitive files are included in `.gitignore`
- Use `.env.example` as a template for required variables
- The project automatically loads environment variables from `.env` files

## Security Features

- **Environment Variable Protection**: All API keys moved to environment variables
- **Git Security**: Comprehensive `.gitignore` prevents sensitive data commits
- **Template Configuration**: `.env.example` provides setup guidance
- PKCE (Proof Key for Code Exchange) for OAuth
- State parameter for CSRF protection
- HttpOnly cookies for token storage
- Secure token validation
- Environment-based configuration

## AI Processing Details

### Input Processing
- Handles ~210 tweets per analysis cycle
- YAML-formatted tweet data with metadata
- Author information and engagement signals
- Retweet source tracking

### Output Generation
- Personalized cold open addressing user
- Host introduction by Ara
- Thematic deep dives with smooth transitions
- Anecdotal interpretations and emotional framing
- Reflective closing monologue

### Customization Options
- `max_topics`: Maximum number of themes (default: 8)
- `min_cluster_size`: Minimum tweets per cluster (default: 3)
- `storytelling_mode`: Narrative depth (concise/story/deep)

## Future Roadmap

<img
  width="800"
  height="800"
  alt="Screenshot 2025-12-07 at 12 23 27 PM (1)"
  src="https://github.com/user-attachments/assets/30ab383b-9c22-44ac-bf5e-34ebe00977ac"
/>

### X Wrapped Integration
- **Personalized X Wrapped**: Real-time, personalized year-end summaries
- **Dynamic Timeline Analysis**: Continuous content generation beyond weekly summaries
- **Enhanced Personalization**: Machine learning-driven content curation

### Chrome Extension Enhancement
- **Seamless X.com Integration**: Native embedding within X platform interface
- **One-Click Podcast Generation**: Direct access from X timeline
- **Real-time Voice Interactions**: Instant Grok Voice mode activation
- **Background Processing**: Automatic timeline analysis and content preparation

## Authors

- **Anitej Thamma**
- **Noah Gundotra**

## License

This project is proprietary software developed for portfolio demonstration purposes.
