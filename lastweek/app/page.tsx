"use client";

import { useState, useEffect, useRef } from "react";

interface Tweet {
  id: string;
  text: string;
  author: string;
  date: string;
  likes: number;
  replies: number;
  retweets: number;
}

const STATUS_URL = "https://19611bcbad0c.ngrok-free.app/status";
const MP3_URL = "https://19611bcbad0c.ngrok-free.app/mp3";

// Helper function to format time in MM:SS
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
function AudioSummaryButton({ isConnected, onWrappedClick }: { isConnected: boolean; onWrappedClick: () => void }) {
  const [isPolling, setIsPolling] = useState(true);
  const [audioReady, setAudioReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timeoutRef = useRef<number | null>(null);

  // Start polling once connected
  useEffect(() => {
    if (!isConnected || audioReady) return;

    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;

      setIsPolling(true);
      setError(null);

      try {
        const res = await fetch(STATUS_URL);
        const data = await res.json().catch(() => ({} as any));

        if (data?.status === "true" || data?.status === true) {
          // Audio is ready: fetch once, stop polling
          const mp3Res = await fetch(MP3_URL);
          if (!mp3Res.ok) {
            if (!cancelled) {
              setError(`Failed to fetch audio (${mp3Res.status})`);
              setIsPolling(false);
            }
            return;
          }

          const blob = await mp3Res.blob();
          const url = URL.createObjectURL(blob);

          if (!cancelled) {
            if (audioUrl) URL.revokeObjectURL(audioUrl);
            setAudioUrl(url);
            setAudioReady(true);
            setIsPolling(false);

            if (audioRef.current) {
              try {
                await audioRef.current.play();
                setIsPlaying(true);
              } catch (e) {
                console.warn("Autoplay blocked:", e);
              }
            }
          }

          return; // stop polling
        }

        // Not ready yet → schedule next poll in 30s
        if (!cancelled) {
          timeoutRef.current = window.setTimeout(poll, 30_000);
        }
      } catch (e) {
        console.error("Polling error:", e);
        if (!cancelled) {
          setError("Error while checking audio status");
          timeoutRef.current = window.setTimeout(poll, 30_000);
        }
      }
    };

    // Kick off initial poll
    poll();

    return () => {
      cancelled = true;
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [isConnected, audioReady]);

  // Keep isPlaying in sync and track audio progress
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    
    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };
    
    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };
    
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    
    return () => {
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
    };
  }, []);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (audioRef.current) audioRef.current.pause();
    };
  }, [audioUrl]);

  const handleTogglePlayback = async () => {
    if (!audioReady || !audioRef.current) return;
    try {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        await audioRef.current.play();
        setIsPlaying(true);
      }
    } catch (e) {
      console.error("Error toggling playback:", e);
    }
  };

  const disabled = !audioReady || isPolling;

  const inner = (
    <>
      <svg
        className="w-4 h-4 mr-2 animate-spin"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        ></circle>
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
      </svg>
      <span>Preparing your audio summary...</span>
    </>
  );

  const inner2 = (
    <>
      {isPlaying ? (
        <>
          <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 4h4v16H6zm8 0h4v16h-4z" />
          </svg>
          Pause
        </>
      ) : (
        <>
          <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
          Play
        </>
      )}
    </>
  );
  return (
    <>
      {/* Hidden audio element is localized here */}
      <audio ref={audioRef} src={audioUrl ?? undefined} hidden />

      <div className="mt-6 flex flex-col items-center space-y-3">
        {/* Audio Player Container */}
        <div className="flex items-center justify-center gap-4">
          {/* X Wrapped Button */}
          {audioReady && (
            <button
              onClick={onWrappedClick}
              className="inline-flex items-center px-6 py-3 rounded-lg text-sm font-medium font-sans btn-secondary text-white shadow-md transition-all duration-200"
            >
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              X Wrapped
            </button>
          )}
          
          <button
            onClick={audioReady ? handleTogglePlayback : undefined}
            disabled={disabled}
            className={`inline-flex items-center px-6 py-3 rounded-lg text-sm font-medium font-sans transition-all duration-200 ${
              disabled
                ? "btn-secondary opacity-50 cursor-default"
                : "btn-primary text-white shadow-md"
            }`}
          >
            {/* "Zombie" / refresh button while waiting */}
            {(!audioReady || isPolling) && inner}
            {audioReady && !isPolling && inner2}
          </button>
          
          {/* Waveform Visualizer */}
          {audioReady && (
            <div className="flex items-center px-6 py-3 bg-card border border-theme rounded-lg shadow-sm">
              <div className={`flex items-center gap-1.5 ${isPlaying ? 'animate-pulse' : ''}`}>
                {[...Array(15)].map((_, i) => {
                  const heights = [12, 18, 15, 20, 14, 22, 16, 14, 19, 13, 21, 15, 17, 14, 16];
                  const durations = [0.8, 0.9, 0.7, 1.0, 0.85, 0.95, 0.75, 0.9, 0.8, 1.0, 0.85, 0.7, 0.95, 0.8, 0.9];
                  return (
                    <div
                      key={i}
                      className={`waveform-bar rounded-full transition-all duration-150`}
                      style={{
                        backgroundColor: 'var(--button-primary)',
                        ...{
                          width: '3px',
                          height: `${heights[i]}px`,
                          animationDelay: `${i * 80}ms`,
                          animation: isPlaying
                            ? `wave ${durations[i]}s ease-in-out infinite`
                            : 'none',
                        }
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
        
        {/* Progress indicator */}
        {audioReady && duration > 0 && (
          <div className="w-full max-w-md">
            <div className="flex justify-between text-xs font-sans mb-1" style={{ color: 'var(--foreground)', opacity: 0.6 }}>
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
            <div className="h-1 border-theme rounded-sm overflow-hidden" style={{ backgroundColor: 'var(--card-background)' }}>
              <div
                className="h-full transition-all duration-200"
                style={{ 
                  backgroundColor: 'var(--button-primary)',
                  width: `${(currentTime / duration) * 100}%` 
                }}
              />
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs text-red-500 dark:text-red-400">{error}</p>
        )}
      </div>
    </>
  );
}

// X Wrapped Modal Component
function XWrappedModal({ isOpen, onClose, username }: { isOpen: boolean; onClose: () => void; username: string | null }) {
  if (!isOpen) return null;

  // Hardcoded data for demo
  const wrappedData = {
    topTweets: [
      {
        text: "PRESIDENT TRUMP: EUROPE IS IN SERIOUS TROUBLE They've been invaded by a force of illegal aliens like nobody's ever seen before.",
        likes: 34164,
        retweets: 5138,
      },
      {
        text: "The European Union is not DEMOcracy – rule of the people – but rather BUREAUcracy – rule of the unelected bureaucrats!",
        likes: 44729,
        retweets: 5537,
      },
    ],
    totalPosts: 127,
    topInteractions: [
      { name: "@elonmusk", count: 42 },
      { name: "@naval", count: 38 },
      { name: "@balajis", count: 31 },
    ],
    topKeywords: ["AI", "Europe", "Democracy", "Technology", "Future"],
    engagementRate: "8.7%",
    totalImpressions: "1.2K",
  };

  const handleShare = async () => {
    const shareText = `Check out my X Wrapped! 🎉\n\n📊 ${wrappedData.totalPosts} posts\n❤️ Top tweet: ${wrappedData.topTweets[0].likes.toLocaleString()} likes\n🔥 ${wrappedData.totalImpressions} impressions\n\n#XWrapped`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My X Wrapped',
          text: shareText,
        });
      } catch (err) {
        console.log('Share cancelled or failed');
      }
    } else {
      // Fallback to copying to clipboard
      navigator.clipboard.writeText(shareText);
      alert('Copied to clipboard!');
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 animate-fadeIn"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div 
          className="bg-card rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto pointer-events-auto animate-slideUp border border-theme"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="relative p-8" style={{ color: 'var(--foreground)' }}>
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-md btn-secondary hover:opacity-80 flex items-center justify-center transition-opacity"
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            <div className="relative">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 btn-primary rounded-md flex items-center justify-center">
                  <span className="text-2xl font-bold text-white">X</span>
                </div>
                <div>
                  <h2 className="text-3xl font-bold font-serif">Your Last Week Wrapped</h2>
                  <p className="font-sans" style={{ opacity: 0.7 }}>@{username || 'user'}'s week on X</p>
                </div>
              </div>
              
              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="border border-theme rounded-lg p-4" style={{ backgroundColor: 'var(--card-background)' }}>
                  <div className="text-3xl font-bold font-serif mb-1">{wrappedData.totalPosts}</div>
                  <div className="text-sm font-sans" style={{ opacity: 0.7 }}>Total Posts</div>
                </div>
                <div className="border border-theme rounded-lg p-4" style={{ backgroundColor: 'var(--card-background)' }}>
                  <div className="text-3xl font-bold font-serif mb-1">{wrappedData.totalImpressions}</div>
                  <div className="text-sm font-sans" style={{ opacity: 0.7 }}>Impressions</div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Content */}
          <div className="px-8 pb-8 space-y-6">
            {/* Top Tweets */}
            <div className="border border-theme rounded-lg p-6" style={{ backgroundColor: 'var(--card-background)', color: 'var(--foreground)' }}>
              <h3 className="text-xl font-bold font-serif mb-4 flex items-center gap-2">
                <span className="text-2xl">🔥</span> Your Top Tweets (Last Week)
              </h3>
              {wrappedData.topTweets.map((tweet, i) => (
                <div key={i} className="mb-4 last:mb-0 border border-theme rounded-md p-4">
                  <p className="text-sm mb-3 font-sans" style={{ opacity: 0.9 }}>{tweet.text.substring(0, 100)}...</p>
                  <div className="flex gap-4 text-xs">
                    <span className="flex items-center gap-1">
                      <svg className="w-4 h-4 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                      </svg>
                      {tweet.likes.toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
                      </svg>
                      {tweet.retweets.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Top Interactions */}
            <div className="border border-theme rounded-lg p-6" style={{ backgroundColor: 'var(--card-background)', color: 'var(--foreground)' }}>
              <h3 className="text-xl font-bold font-serif mb-4 flex items-center gap-2">
                <span className="text-2xl">🤝</span> Top Interactions
              </h3>
              <div className="space-y-3">
                {wrappedData.topInteractions.map((user, i) => (
                  <div key={i} className="flex items-center justify-between border border-theme rounded-md p-3">
                    <span className="font-medium font-sans">{user.name}</span>
                    <span className="text-sm btn-secondary text-white px-3 py-1 rounded-md">{user.count} interactions</span>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Top Keywords */}
            <div className="border border-theme rounded-lg p-6" style={{ backgroundColor: 'var(--card-background)', color: 'var(--foreground)' }}>
              <h3 className="text-xl font-bold font-serif mb-4 flex items-center gap-2">
                <span className="text-2xl">💬</span> Your Top Keywords
              </h3>
              <div className="flex flex-wrap gap-2">
                {wrappedData.topKeywords.map((keyword, i) => (
                  <span 
                    key={i} 
                    className="px-4 py-2 btn-secondary text-white rounded-md text-sm font-medium font-sans"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
            
            {/* Share Button */}
            <button
              onClick={handleShare}
              className="w-full btn-primary text-white font-bold font-sans py-4 rounded-lg transition-all shadow-lg flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m9.032 4.026a9.001 9.001 0 01-7.432 0m9.032-4.026A9.001 9.001 0 0112 3c-4.474 0-8.268 3.12-9.032 7.326m0 0A9.001 9.001 0 0012 21c4.474 0 8.268-3.12 9.032-7.326" />
              </svg>
              Share Your Wrapped
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Home() {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tweets, setTweets] = useState<Tweet[]>([]);
  const [loadingTweets, setLoadingTweets] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [userFullName, setUserFullName] = useState<string | null>(null);
  const [showWrapped, setShowWrapped] = useState(false);

  // Audio-related state

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get("error") === "auth_failed") {
          setError("Authentication failed. Please try again.");
          window.history.replaceState({}, document.title, "/");
        }

        const response = await fetch("/api/auth/status");
        const data = await response.json();
        setIsConnected(data.authenticated);
      } catch (err) {
        console.error("Auth check failed:", err);
      } finally {
        setCheckingAuth(false);
      }
    };

    checkAuth();
  }, []);

  useEffect(() => {
    if (!isConnected) return;

    let cancelled = false;

    const fetchTweets = async () => {
      setLoadingTweets(true);
      try {
        const response = await fetch("/api/tweets/week");
        const data = await response.json();
        if (!cancelled && response.ok) {
          setTweets(data.tweets);
          setUsername(data.username);
          setUserFullName(data.user_full_name);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to fetch tweets:", err);
        }
      } finally {
        if (!cancelled) setLoadingTweets(false);
      }
    };

    fetchTweets();

    return () => {
      cancelled = true;
    };
  }, [isConnected]);

  const handleConnectTwitter = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/login");

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || "Failed to connect to X");
        setIsLoading(false);
        return;
      }

      window.location.href = "/api/login";
    } catch (err) {
      setError("Network error. Please try again.");
      setIsLoading(false);
    }
  };

  // Show loading state while checking auth
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex flex-col items-center justify-center">
        <div className="text-center">
          <svg
            className="w-12 h-12 mx-auto mb-4 animate-spin text-blue-600"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <p className="text-gray-600 dark:text-gray-300">
            Checking authentication...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: 'var(--background)' }}>
      {/* X Wrapped Modal */}
      <XWrappedModal isOpen={showWrapped} onClose={() => setShowWrapped(false)} username={username} />
      
      {/* Hidden audio element for playback */}

      {/* Header */}
      <header className="border-b border-theme glass-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 btn-primary rounded-md flex items-center justify-center">
                <span className="text-white font-bold text-lg">X</span>
              </div>
              <h1 className="text-2xl font-bold font-serif" style={{ color: 'var(--foreground)' }}>
                Last Week on X
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              {isConnected ? (
                <button
                  onClick={() => (window.location.href = "/api/logout")}
                  className="px-4 py-2 text-sm btn-secondary rounded-md font-sans"
                >
                  Sign Out
                </button>
              ) : (
                <span className="text-sm font-sans" style={{ color: 'var(--foreground)', opacity: 0.6 }}>
                  Analyze your Twitter activity
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col overflow-hidden max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-0">
        {!isConnected ? (
          /* Landing Page */
          <div className="text-center">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-4xl font-bold font-serif mb-6" style={{ color: 'var(--foreground)' }}>
                Discover Your Twitter Journey
              </h2>
              <p className="text-xl font-sans mb-12" style={{ color: 'var(--foreground)', opacity: 0.8 }}>
                Get insights into your Twitter activity from the past week. See
                your most liked tweets, engagement patterns, and discover what
                resonated with your audience.
              </p>
              {/* ... unchanged landing cards ... */}

              {/* (keeping your existing cards + error + connect button as-is) */}
              {/* --- START existing landing layout --- */}

              <div className="grid md:grid-cols-3 gap-8 mb-12">
                {/* ... your three feature cards unchanged ... */}
                {/* 1 */}
                <div className="bg-card p-6 rounded-lg shadow-sm border border-theme">
                  <div className="w-12 h-12 btn-primary rounded-md flex items-center justify-center mb-4 mx-auto">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold font-serif mb-2" style={{ color: 'var(--foreground)' }}>
                    Liked Tweets
                  </h3>
                  <p className="font-sans" style={{ color: 'var(--foreground)', opacity: 0.7 }}>
                    Analyze all the tweets you've liked and discover patterns in
                    your interests
                  </p>
                </div>

                {/* 2 */}
                <div className="bg-card p-6 rounded-lg shadow-sm border border-theme">
                  <div className="w-12 h-12 btn-secondary rounded-md flex items-center justify-center mb-4 mx-auto">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 00-2-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 00-2 2m0 0h2a2 2 0 002-2V9a2 2 0 00-2-2H9a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold font-serif mb-2" style={{ color: 'var(--foreground)' }}>
                    Engagement Analytics
                  </h3>
                  <p className="font-sans" style={{ color: 'var(--foreground)', opacity: 0.7 }}>
                    Track your engagement metrics and see what content performs
                    best
                  </p>
                </div>

                {/* 3 */}
                <div className="bg-card p-6 rounded-lg shadow-sm border border-theme">
                  <div className="w-12 h-12 btn-primary rounded-md flex items-center justify-center mb-4 mx-auto">
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold font-serif mb-2" style={{ color: 'var(--foreground)' }}>
                    DM Insights
                  </h3>
                  <p className="font-sans" style={{ color: 'var(--foreground)', opacity: 0.7 }}>
                    Review your direct message activity and conversation
                    patterns
                  </p>
                </div>
              </div>

              {error && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-center">
                    <svg
                      className="w-5 h-5 text-red-600 dark:text-red-400 mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16c-.77.833.192 2.5 1.732 2.5z"
                      />
                    </svg>
                    <div>
                      <h4 className="text-sm font-medium text-red-800 dark:text-red-200">
                        Setup Required
                      </h4>
                      <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                        {error}
                      </p>
                      <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                        Check the README.md file for detailed setup
                        instructions.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={handleConnectTwitter}
                disabled={isLoading}
                className="inline-flex items-center px-8 py-4 btn-primary disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold font-sans rounded-lg transition-all duration-200 shadow-lg"
              >
                {isLoading ? (
                  <>
                    <svg
                      className="w-5 h-5 mr-3 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Connecting...
                  </>
                ) : (
                  <>
                    <svg
                      className="w-5 h-5 mr-3"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                    Connect Your X Account
                  </>
                )}
              </button>

              <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
                We'll redirect you to X to authorize access to your account data
              </p>

              {/* --- END existing landing layout --- */}
            </div>
          </div>
        ) : (
          /* Dashboard */
          <div className="flex-1 flex flex-col space-y-4 overflow-hidden min-h-0">
            <div className="text-center">
<<<<<<< Updated upstream
              <h2 className="text-3xl font-bold font-serif mb-2" style={{ color: 'var(--foreground)' }}>
                Hey {userFullName}
=======
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2 mt-4">
                Hey @{username}
>>>>>>> Stashed changes
              </h2>
              <p className="font-sans" style={{ color: 'var(--foreground)', opacity: 0.7 }}>
                Here's what happened... Last Week on X
              </p>

              {/* Audio control button under welcome text */}
              <AudioSummaryButton isConnected={isConnected} onWrappedClick={() => setShowWrapped(true)} />
            </div>

            {/* Rest of dashboard unchanged (cards + tweets list) */}
            {/* ... your four metric cards and tweets list as before ... */}

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* metric cards unchanged */}
              {/* ... */}
            </div>

            <div className="flex-1 flex flex-col min-h-0 bg-card rounded-lg shadow-sm border border-theme p-6">
              <h3 className="text-lg font-semibold font-serif mb-4" style={{ color: 'var(--foreground)' }}>
                Tweets This Week
              </h3>
              {loadingTweets ? (
                <div className="text-center py-8">
                  <svg
                    className="w-8 h-8 mx-auto mb-2 animate-spin text-blue-600"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <p className="text-gray-600 dark:text-gray-300">
                    Loading tweets...
                  </p>
                </div>
              ) : tweets.length > 0 ? (
                <div className="flex-1 flex flex-col space-y-4 overflow-y-auto">
                  {tweets.map((tweet) => (
                    <div
                      key={tweet.id}
                      className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 "
                    >
                      <p className="text-gray-800 dark:text-gray-200 mb-3">
                        {tweet.text}
                      </p>
                      <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
                        <span>
                          {tweet.author} • {tweet.date}
                        </span>
                        <div className="flex items-center space-x-4">
                          <span className="flex items-center">
                            <svg
                              className="w-4 h-4 mr-1 text-red-500"
                              fill="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                            </svg>
                            {tweet.likes}
                          </span>
                          <span className="flex items-center">
                            <svg
                              className="w-4 h-4 mr-1"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                              />
                            </svg>
                            {tweet.replies}
                          </span>
                          <span className="flex items-center">
                            <svg
                              className="w-4 h-4 mr-1 text-green-500"
                              fill="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
                            </svg>
                            {tweet.retweets}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-600 dark:text-gray-400 py-8">
                  No tweets found for this week.
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
