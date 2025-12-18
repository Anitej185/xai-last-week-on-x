'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import './podcast.css';

interface UserInfo {
  username: string;
  displayName: string;
  profileImage?: string;
}

export default function PodcastPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [podcastText, setPodcastText] = useState('');
  const [isGenerating, setIsGenerating] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    loadUserInfo();
    generatePodcast();

    // Mouse parallax effect for blobs
    const handleMouseMove = (e: MouseEvent) => {
      const blobs = document.querySelectorAll('.blob');
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;

      blobs.forEach((blob, index) => {
        const speed = (index + 1) * 0.3;
        const offsetX = (x - 0.5) * speed * 20;
        const offsetY = (y - 0.5) * speed * 20;

        (blob as HTMLElement).style.transform = `translate(${offsetX}px, ${offsetY}px)`;
      });
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      // Cleanup speech synthesis
      window.speechSynthesis.cancel();
    };
  }, []);

  const loadUserInfo = async () => {
    try {
      const response = await fetch('/api/user');

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        // Demo mode fallback
        setUser({
          username: 'demo_user',
          displayName: 'Demo User',
        });
      }
    } catch (error) {
      console.error('Failed to load user info:', error);
      setUser({
        username: 'user',
        displayName: 'User',
      });
    }
  };

  const generatePodcast = async () => {
    try {
      setIsGenerating(true);
      setError(false);

      const response = await fetch('/api/generate-podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error('Failed to generate podcast');
      }

      const data = await response.json();

      if (data.success) {
        setPodcastText(data.text);
        setIsGenerating(false);
      } else {
        throw new Error(data.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Podcast generation error:', error);
      setError(true);
      setIsGenerating(false);
    }
  };

  const togglePlayback = () => {
    if (isPlaying) {
      pausePlayback();
    } else {
      startPlayback();
    }
  };

  const startPlayback = () => {
    if (!podcastText) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    // Create utterance
    const utterance = new SpeechSynthesisUtterance(podcastText);
    utteranceRef.current = utterance;

    // Configure voice
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v =>
      v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Daniel'))
    ) || voices.find(v => v.lang.startsWith('en')) || voices[0];

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    // Event handlers
    utterance.onstart = () => {
      setIsPlaying(true);
    };

    utterance.onend = () => {
      setIsPlaying(false);
    };

    utterance.onerror = (event) => {
      console.error('Speech error:', event);
      setIsPlaying(false);
    };

    // Start speaking
    window.speechSynthesis.speak(utterance);
  };

  const pausePlayback = () => {
    // Check if speech synthesis is speaking
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      setIsPlaying(false);
    } else if (window.speechSynthesis.paused) {
      // Resume if already paused
      window.speechSynthesis.resume();
      setIsPlaying(true);
    }
  };

  const handleRegenerate = () => {
    // Stop any current playback
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setPodcastText('');
    setIsGenerating(true);
    setError(false);

    // Generate again
    generatePodcast();
  };

  const formatPodcastText = (text: string) => {
    const paragraphs = text.split('\n\n').filter(p => p.trim());
    return paragraphs.map((p, i) => (
      <p key={i}>{p.trim()}</p>
    ));
  };

  return (
    <>
      {/* Animated Blob Background */}
      <div className="blob-container">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
        <div className="blob blob-4"></div>
        <div className="blob blob-5"></div>
      </div>

      {/* Glass overlay for depth */}
      <div className="glass-overlay"></div>

      {/* Logout link */}
      <a href="/api/logout" className="logout-link">← Sign out</a>

      {/* Main Content */}
      <main className="podcast-container">
        <div className="podcast-card">
          {/* User Info */}
          <div className="user-info" id="userInfo">
            <div className="user-avatar">
              {user?.profileImage ? (
                <img src={user.profileImage} alt={user.displayName} />
              ) : (
                <span>{user?.displayName.charAt(0).toUpperCase() || '?'}</span>
              )}
            </div>
            <div className="user-details">
              <div className="user-name">{user?.displayName || 'Loading...'}</div>
              <div className="user-handle">@{user?.username || '...'}</div>
            </div>
          </div>

          {/* Status section (shown during generation) */}
          {isGenerating && (
            <>
              <div className="podcast-status">
                <div className="status-icon"></div>
                <h2 className="status-title">
                  {error ? 'Generation failed' : 'Generating your podcast...'}
                </h2>
                <p className="status-subtitle">
                  {error
                    ? 'Something went wrong. Please try again.'
                    : 'Analyzing your timeline and creating your weekly summary'}
                </p>
              </div>

              {/* Progress bar */}
              <div className="progress-container">
                <div className="progress-bar">
                  <div className={`progress-fill ${!error ? 'indeterminate' : ''}`} style={error ? { width: '0%' } : {}}></div>
                </div>
                <p className="progress-text">
                  {error ? 'Click regenerate to try again' : 'This may take a moment...'}
                </p>
              </div>
            </>
          )}

          {/* Podcast content (hidden until generated) */}
          {!isGenerating && podcastText && (
            <>
              <div className="podcast-status">
                <div className="status-icon"></div>
                <h2 className="status-title">Your podcast is ready!</h2>
                <p className="status-subtitle">Listen to your personalized weekly summary</p>
              </div>

              <div className="podcast-content">
                <div>{formatPodcastText(podcastText)}</div>
              </div>
            </>
          )}

          {/* Audio controls */}
          {(!isGenerating || error) && (
            <div className="audio-controls">
              {!error && podcastText && (
                <div className="audio-player-wrapper">
                  <button className="control-btn primary" onClick={togglePlayback}>
                    {isPlaying ? (
                      <>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="6" y="4" width="4" height="16"/>
                          <rect x="14" y="4" width="4" height="16"/>
                        </svg>
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5v14l11-7z"/>
                        </svg>
                        <span>Play</span>
                      </>
                    )}
                  </button>
                  
                  {/* Waveform Visualizer */}
                  <div className="waveform-visualizer">
                    <div className={`waveform-container ${isPlaying ? 'playing' : ''}`}>
                      <div className="waveform-bar" style={{ animationDelay: '0ms' }}></div>
                      <div className="waveform-bar" style={{ animationDelay: '150ms' }}></div>
                      <div className="waveform-bar" style={{ animationDelay: '300ms' }}></div>
                      <div className="waveform-bar" style={{ animationDelay: '75ms' }}></div>
                      <div className="waveform-bar" style={{ animationDelay: '225ms' }}></div>
                      <div className="waveform-bar" style={{ animationDelay: '375ms' }}></div>
                      <div className="waveform-bar" style={{ animationDelay: '100ms' }}></div>
                      <div className="waveform-bar" style={{ animationDelay: '250ms' }}></div>
                      <div className="waveform-bar" style={{ animationDelay: '175ms' }}></div>
                      <div className="waveform-bar" style={{ animationDelay: '325ms' }}></div>
                    </div>
                  </div>
                </div>
              )}
              <button className="control-btn secondary" onClick={handleRegenerate}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 4v6h6M23 20v-6h-6"/>
                  <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/>
                </svg>
                <span>Regenerate</span>
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Floating particles */}
      <div className="particles">
        <div className="particle"></div>
        <div className="particle"></div>
        <div className="particle"></div>
        <div className="particle"></div>
        <div className="particle"></div>
        <div className="particle"></div>
      </div>
    </>
  );
}

