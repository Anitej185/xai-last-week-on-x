import json
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone
import tweepy
from strands import Agent, tool
from strands.models.openai import OpenAIModel
from utils import normalize_likes

# Set your keys
XAI_API_KEY = os.getenv("XAI_API_KEY")
TWITTER_BEARER_TOKEN = os.getenv('TWITTER_BEARER_TOKEN')

if not XAI_API_KEY:
    raise ValueError("Please set XAI_API_KEY environment variable")

if not TWITTER_BEARER_TOKEN:
    print("Warning: No TWITTER_BEARER_TOKEN; searches will fail")

# Setup model
grok_model = OpenAIModel(
    client_args={
        "api_key": XAI_API_KEY,
        "base_url": "https://api.x.ai/v1",
    },
    model_id="grok-4-1-fast-non-reasoning",  # Update to available model
    params={"temperature": 0.3},
)

# Load SOP
# sop_path = Path("xai_strands_sop.md")
sop_path = Path("raw_sop.md")
system_prompt = sop_path.read_text(encoding="utf-8")

def get_user() -> str:
    client = tweepy.Client(bearer_token=TWITTER_BEARER_TOKEN)
    client.get_me()

# Define tool function for agent (if framework supports function calling)
@tool
def search_recent_tweets(query: str) -> str:
    """Tool to search recent tweets on topics for missed content.
    """
    if not TWITTER_BEARER_TOKEN:
        return json.dumps({"error": "No bearer token"})

    client = tweepy.Client(bearer_token=TWITTER_BEARER_TOKEN)

    start_time = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat(timespec="seconds").replace("+00:00", "Z")

    try:
        response = client.search_recent_tweets(
            query=query,
            start_time=start_time,
            max_results=20,
            tweet_fields=["id", "text", "created_at", "author_id", "public_metrics", "entities", "context_annotations", "lang", "possibly_sensitive"],
            expansions=["author_id"],
            user_fields=["username", "name"]
        )
        # Process to dicts as in twitter_search.py
        tweets = []
        if response.data:
            user_dict = {u.id: {"username": u.username, "name": u.name} for u in response.includes.get("users", [])}
            for tweet in response.data:
                user = user_dict.get(tweet.author_id, {})
                t_dict = {
                    "id": str(tweet.id),
                    "text": tweet.text,
                    "url": f"https://x.com/{user.get('username', 'i')}/status/{tweet.id}",
                    "author": user,
                    "lang": tweet.lang,
                    "possibly_sensitive": tweet.possibly_sensitive,
                    # add more
                }
                if t_dict["lang"] == "en" and not t_dict["possibly_sensitive"]:
                    tweets.append(t_dict)
        return json.dumps(tweets)
    except Exception as e:
        return json.dumps({"error": str(e)})


# Create agent
agent = Agent(
    model=grok_model,
    system_prompt=system_prompt,
    # Assuming framework allows tools; if not, agent will use bash as per SOP
    # tools=[search_recent_tweets]  # if supported, define as dict or use strands_agents_tools
)

# tweets = search_recent_tweets("vLLM")
# print(tweets)
# # Load data
# try:
#     with open("liked_tweets.json", "r") as f:
#         data = json.load(f)
#     liked_tweets_data = normalize_likes(data)  # assume matches contract, or {"tweets": data["tweets"]}
# except:
#     liked_tweets_data = {"tweets": [], "meta": {"tweet_count": 0}}

# user_prompt = f"""
# Follow the SOP to analyze liked tweets and search for recent missed ones.

# liked_tweets_data: {json.dumps(liked_tweets_data, ensure_ascii=False)}

# options: {{"days_back": 7}}
# """

with open("tl.txt", "r") as f:
    feed_data = f.read()

user_prompt = f"""
Follow the SOP to analyze the user's feed and produce an amazing podcast that captives from the get go.

user: @ngundotra
display name: Noah Gundotra
users feed: {feed_data}
"""

# Run agent
response = agent(user_prompt)

# Assume response is the JSON output from SOP
try:
    output = json.loads(response.message['content'][-1]['text'])
    with open("xai_analysis_output.json", "w") as f:
        json.dump(output, f, indent=2)
    print("Output saved to xai_analysis_output.json")
    print(json.dumps(output, indent=2))
except:
    print("Raw response:", response)
    with open("xai_analysis_raw.txt", "w") as f:
        f.write(response.message['content'][-1]['text'])