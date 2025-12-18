import json
import os
from datetime import datetime, timedelta
from typing import List, Dict
try:
    import litellm
except ImportError:
    print("Install litellm: uv add litellm")
    raise

# For full: pip install tweepy boto3
# Env: GROK_API_KEY=sk-... (xAI key)
# Note: LiteLLM supports xAI/Grok - see https://litellm.vercel.app/docs/providers/xai for setup

def load_tweets(file_path: str = 'liked_tweets.json') -> List[Dict]:
    """Load and filter recent tweets from JSON."""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        tweets = data.get('tweets', [])
        # Filter last 30 days
        cutoff = datetime.now() - timedelta(days=30)
        recent = [t for t in tweets 
                  if datetime.fromisoformat(t['created_at'].replace('Z', '+00:00')) > cutoff]
        print(f"Loaded {len(recent)} recent tweets from {len(tweets)} total.")
        return recent
    except FileNotFoundError:
        print(f"File {file_path} not found. Create with liked tweets data.")
        return []

def extract_topics(tweets: List[Dict]) -> Dict:
    """Extract topics using Grok API via LiteLLM."""
    if not tweets:
        return {"topics": [], "error": "No tweets"}
    
    texts = [t['text'] for t in tweets[:50]]  # Limit context window/cost
    prompt = """
    Analyze these user-liked tweet texts for topics and trends.
    Texts: {}
    
    Output strict JSON:
    {{
        "topics": ["top 5-10 topics e.g. AI advancements"],
        "trends": ["key trends e.g. agentic AI rise"],
        "authors": ["notable author_ids or mentions"],
        "sentiment": "overall vibe summary"
    }}
    """.format(json.dumps(texts, ensure_ascii=False))
    
    api_key = os.getenv("XAI_API_KEY")
    if not api_key:
        raise ValueError("Please set XAI_API_KEY environment variable")
    
    try:
        response = litellm.completion(
            model="xai/grok-beta",  # Check LiteLLM docs for exact; fallback "grok/grok-beta"
            messages=[{"role": "system", "content": "You are a helpful tweet analyst."},
                      {"role": "user", "content": prompt}],
            api_key=api_key,
            temperature=0.5,
            max_tokens=500
        )
        content = response.choices[0].message.content.strip()
        # Parse JSON from response (handle markdown if any)
        start = content.find('{')
        end = content.rfind('}') + 1
        result = json.loads(content[start:end])
        return result
    except Exception as e:
        print(f"Grok API error: {e}")
        return {"topics": ["AI", "Tech Trends"], "error": str(e)}  # Fallback

def research_missed(topics: List[str]) -> List[Dict]:
    """Placeholder for last 7 days research - integrate Tweepy."""
    print("TODO: Use Tweepy to search recent tweets on topics.")
    # Example stub
    seven_days_ago = (datetime.now() - timedelta(days=7)).strftime('%Y-%m-%d')
    return [
        {"topic": topic, "missed": f"Recent tweet on {topic} since {seven_days_ago}", "why": "High engagement"}
        for topic in topics[:3]
    ]

def generate_podcast_script(topics: Dict, missed: List[Dict]) -> str:
    """Generate podcast-style summary script."""
    topics_str = json.dumps(topics)
    missed_str = json.dumps(missed)
    prompt = f"""
    Write a podcast episode script (~600 words) summarizing user's liked tweets.
    
    Analysis: {topics_str}
    Missed highlights: {missed_str}
    
    Style: Fun, narrative like a tech podcast (e.g., "Hey folks, this week your likes were all about...").
    Structure:
    - Intro: Hook + overview.
    - Highlights: 3-5 tweet/theme spotlights.
    - Missed section: "Don't miss these gems from the last week!"
    - Outro: Reflection + teaser.
    
    Output plain text script.
    """
    
    api_key = os.getenv("XAI_API_KEY")
    response = litellm.completion(
        model="xai/grok-beta",
        messages=[{"role": "user", "content": prompt}],
        api_key=api_key,
        temperature=0.8,
        max_tokens=1000
    )
    return response.choices[0].message.content

def main():
    tweets = load_tweets()
    if not tweets:
        print("No data. Run tweet fetcher first.")
        return
    
    topics = extract_topics(tweets)
    print("Topics extracted:", topics)
    
    missed_topics = topics.get("topics", [])
    missed = research_missed(missed_topics)
    
    script = generate_podcast_script(topics, missed)
    
    output_file = "podcast_summary.md"
    with open(output_file, "w", encoding="utf-8") as f:
        f.write(f"# Weekly Strands Podcast Summary\n\n{script}")
    
    print(f"Podcast script saved to {output_file}")
    print("\nPreview:\n", script[:300])

if __name__ == "__main__":
    main()