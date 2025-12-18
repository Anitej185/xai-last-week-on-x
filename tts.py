#!/usr/bin/env python3
"""
XAI Text-to-Speech (TTS) Example - Python

Converts text to speech using XAI's audio API.
"""

import os
import sys
from pathlib import Path
import requests
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configuration
XAI_API_KEY = os.getenv("XAI_API_KEY")
BASE_URL = os.getenv("BASE_URL", "https://api.x.ai/v1")
API_URL = f"{BASE_URL}/audio/speech"

# Output directory
OUTPUT_DIR = Path(__file__).parent / "audio"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def text_to_speech(
    text: str,
    voice: str = "Ara",
    response_format: str = "mp3",
    output_file: str = None
) -> str:
    """
    Convert text to speech using XAI API.
    
    Args:
        text: The text to convert to speech
        voice: Voice to use (default: "Ara")
        response_format: Audio format (mp3, wav, opus, flac, pcm)
        output_file: Output filename (auto-generated if None)
    
    Returns:
        Path to the generated audio file
    """
    if not XAI_API_KEY:
        raise ValueError("XAI_API_KEY not found in environment variables")
    
    # Generate output filename if not provided
    if not output_file:
        output_file = f"speech_{voice.lower()}.{response_format}"
    
    output_path = OUTPUT_DIR / output_file
    
    print(f"Converting text to speech...")
    print(f"  Text: {text[:50]}{'...' if len(text) > 50 else ''}")
    print(f"  Voice: {voice}")
    print(f"  Format: {response_format}")
    
    # Make API request
    headers = {
        "Authorization": f"Bearer {XAI_API_KEY}",
        "Content-Type": "application/json",
    }
    
    data = {
        "input": text,
        "voice": voice,
        "response_format": response_format,
    }
    
    try:
        response = requests.post(API_URL, headers=headers, json=data)
        response.raise_for_status()
        
        # Save audio file
        with open(output_path, "wb") as f:
            f.write(response.content)
        
        print(f"Audio saved to: {output_path}")
        print(f"   Size: {len(response.content)} bytes")
        return str(output_path)
        
    except requests.exceptions.RequestException as e:
        print(f"❌ Error: {e}")
        if hasattr(e.response, 'text'):
            print(f"   Response: {e.response.text}")
        raise


def main():
    """Main function with examples"""
    print("=" * 60)
    print("XAI Text-to-Speech Example")
    print("=" * 60)
    
    # Test text for all voices
    # test_text = "Hey there, fellow tech enthusiasts and curious minds—welcome back to 'Noah's Niche,' where we dive into the world of Noah Gundotra's latest likes on X. Today, we're unpacking a whirlwind of topics from the past few days, all centered around cutting-edge tech, celebrity buzz, and a dash of politics. Let's kick things off with the big one: AI and emerging technologies. Noah's clearly hooked on the future of innovation, like that tweet about raising $7M for AI agents that actually learn and adapt—it's all about making tech smarter and more efficient. Then there's Grok, Elon Musk's AI wizard, dominating as a quant trader; it's like watching a sci-fi movie unfold in real time. \n\nShifting gears, we can't ignore Elon Musk's influence—another hot topic in Noah's feed. From his witty take on funding GPUs to promises of open-sourcing the X codebase, it's clear Noah admires that fearless leadership driving companies like SpaceX forward. These tweets show a fascination with how one person can shake up the tech world. \n\nOn a lighter note, let's talk pop culture and everyday entertainment. Who knew Justin Bieber's rant about app glitches would resonate so much? It's a fun reminder that even celebrities deal with the same tech frustrations we do, mixed in with memes about Squid Game and random laughs. This stuff adds a playful vibe to Noah's interests. \n\nWrapping up the main segments, we've got politics and social issues making a strong appearance. Tweets from the White House on tough policies and stories of folks leaving SpaceX for Congress highlight Noah's engagement with real-world events. It's all about how tech and society collide. \n\nOverall, these trends paint Noah as a well-rounded thinker—deep into AI and leadership, but not afraid to enjoy the lighter side of life. Looking ahead, keep an eye on more AI breakthroughs; they seem to be stealing the show. Thanks for tuning in, and until next time, stay curious!"
    test_text = Path("xai_analysis_raw.txt").read_text(encoding="utf-8")
    
    # Available voices
    voices = [
        ("Ara", "Female"),
        # ("Rex", "Male"),
        # ("Sal", "Voice"),
        # ("Eve", "Female"),
        # ("Una", "Female"),
        # ("Leo", "Male"),
    ]
    
    print(f"\nTesting all {len(voices)} voices...")
    print()
    
    # Test each voice
    for voice_name, voice_type in voices:
        print(f"Voice: {voice_name} ({voice_type})")
        text_to_speech(
            test_text,
            voice=voice_name,
            response_format="mp3",
            output_file=f"{voice_name.lower()}_sample.mp3",
        )
        print()
    
    print("=" * 60)
    print(f"All audio files saved to: {OUTPUT_DIR}")
    print("=" * 60)


if __name__ == "__main__":
    main()

