import argparse
import json
import os
from datetime import datetime, timedelta, timezone
import tweepy

def main():
    parser = argparse.ArgumentParser(description="Search recent tweets using X API v2")
    parser.add_argument("--query", required=True, help="The search query string")
    parser.add_argument("--start_time", required=False, help="ISO8601 start time, defaults to 7 days ago")
    parser.add_argument("--max_results", type=int, default=10, help="Max results, up to 100")
    args = parser.parse_args()

    bearer_token = os.getenv("TWITTER_BEARER_TOKEN")
    if not bearer_token:
        print(json.dumps({"error": "TWITTER_BEARER_TOKEN environment variable not set"}))
        return 1

    client = tweepy.Client(bearer_token=bearer_token)

    if not args.start_time:
        start_time = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat(timespec="seconds").replace("+00:00", "Z")
    else:
        start_time = args.start_time

    try:
        response = client.search_recent_tweets(
            query=args.query,
            start_time=start_time,
            max_results=min(args.max_results, 100),
            tweet_fields=[
                "id", "text", "created_at", "author_id", "public_metrics", 
                "entities", "context_annotations", "conversation_id", "lang", "possibly_sensitive"
            ],
            expansions=["author_id"],
            user_fields=["id", "username", "name"]
        )

        tweets = []
        if response.data:
            user_dict = {u.id: u for u in response.includes.get("users", []) if hasattr(response.includes, 'users')} if response.includes else {}
            for tweet in response.data:
                user = user_dict.get(tweet.author_id)
                tweet_dict = {
                    "id": str(tweet.id),
                    "text": tweet.text,
                    "created_at": tweet.created_at.isoformat() if tweet.created_at else None,
                    "author": {
                        "id": str(user.id) if user else None,
                        "username": getattr(user, "username", None) if user else None,
                        "name": getattr(user, "name", None) if user else None
                    },
                    "conversation_id": tweet.conversation_id,
                    "lang": tweet.lang,
                    "possibly_sensitive": tweet.possibly_sensitive,
                    "url": f"https://x.com/{getattr(user, 'username', 'i')}/status/{tweet.id}" if user else f"https://x.com/i/status/{tweet.id}",
                    "entities": tweet.entities._asdict() if tweet.entities else None,
                    "context_annotations": [ca._asdict() for ca in (tweet.context_annotations or [])],
                    "public_metrics": tweet.public_metrics._asdict() if tweet.public_metrics else None
                }
                tweets.append(tweet_dict)

        # Filter english, not sensitive
        filtered = [t for t in tweets if t["lang"] == "en" and not t["possibly_sensitive"]]

        print(json.dumps(filtered, default=str, indent=2))
    except tweepy.TooManyRequests:
        print(json.dumps({"error": "Rate limit exceeded"}))
    except Exception as e:
        print(json.dumps({"error": str(e)}))

if __name__ == "__main__":
    import sys
    sys.exit(main() or 0)