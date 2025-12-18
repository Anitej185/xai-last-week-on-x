import os
import re
from pathlib import Path
from datetime import datetime
import json
from typing import Dict, Any, List
import tweepy
import requests
import yaml

from strands import Agent, tool


def normalize_likes(raw):
    users_by_id = {u["id"]: u for u in raw.get("includes", {}).get("users", [])}
    tweets = []

    for t in raw.get("tweets", []):
        author = users_by_id.get(t["author_id"], {})
        tweet = {
            "id": t["id"],
            "text": t["text"],
            "created_at": t.get("created_at"),
            "author": {
                # "id": t.get("author_id"),
                "username": author.get("username"),
                "name": author.get("name"),
            },
            "conversation_id": t.get("conversation_id"),
            "lang": t.get("lang"),
            "url": (
                f"https://x.com/{author.get('username')}/status/{t['id']}"
                if author.get("username")
                else None
            ),
            "entities": {
                "annotations": [
                    {"type": a.get("type"), "normalized_text": a.get("normalized_text")}
                    for a in t.get("entities", {}).get("annotations", [])
                ],
                "hashtags": [
                    h.get("tag") for h in t.get("entities", {}).get("hashtags", [])
                ],
                "urls": [
                    {"expanded_url": u.get("expanded_url")}
                    for u in t.get("entities", {}).get("urls", [])
                ],
            },
            "context_annotations": [
                {
                    "domain_name": ca["domain"]["name"],
                    "entity_name": ca["entity"]["name"],
                }
                for ca in t.get("context_annotations", []) or []
            ],
            "public_metrics": t.get("public_metrics", {}),
        }
        tweet = trim_context_annotations(tweet, max_annotations=3)
        tweets.append(tweet)

    tweets = tweets[:50]
    return {
        "user": {
            # "id": "ngundotra",
            "handle": "ngundotra",
            "name": "Noah Gundotra",
        },
        "meta": {
            "source": "x-api-v2",
            "generated_at": datetime.utcnow().isoformat() + "Z",
            "tweet_count": len(tweets),
        },
        "tweets": tweets,
    }


def trim_context_annotations(
    tweet: Dict[str, Any], max_annotations: int = 3
) -> Dict[str, Any]:
    """
    Mutates a tweet dict in-place, trimming context_annotations down to at most `max_annotations`
    using:
      1) only entries with a non-empty entity_name
      2) dedupe by entity_name
      3) sort by length of entity_name (desc), then domain_name
    """
    ctx = tweet.get("context_annotations") or []
    if not ctx:
        return tweet

    # 1) filter to valid entity_names
    filtered: List[Dict[str, Any]] = []
    seen_entities = set()

    for item in ctx:
        entity_name = item.get("entity_name")
        if not isinstance(entity_name, str) or not entity_name.strip():
            continue

        key = entity_name.strip()
        if key in seen_entities:
            # dedupe entity_name
            continue

        seen_entities.add(key)
        filtered.append(item)

    # If we now have <= max_annotations, just keep them
    if len(filtered) <= max_annotations:
        tweet["context_annotations"] = filtered
        return tweet

    # 2) sort by length of entity_name (desc), then domain_name
    filtered.sort(
        key=lambda x: (
            len(x.get("entity_name", "")),  # longer names first
            x.get("domain_name", ""),  # tie-breaker
        )
    )

    tweet["context_annotations"] = filtered[:max_annotations]
    return tweet


def unify_tweets_with_authors(response: Dict[str, Any]) -> List[Dict[str, Any]]:
    tweets = response.get("data", [])
    includes = response.get("includes", {})
    users = includes.get("users", [])

    user_by_id = {user["id"]: user for user in users if "id" in user}

    enriched_tweets = []
    for tweet in tweets:
        author_id = tweet.get("author_id")
        author = user_by_id.get(author_id)
        tweet_with_author = {**tweet, "author": author}
        enriched_tweets.append(tweet_with_author)

    return enriched_tweets


def fetch_user_timeline_enriched(
    user_id: str,
    bearer_token: str,
    start_time: str,
    max_tweets: int = 210,
    per_page: int = 100,
) -> List[Dict[str, Any]]:
    """
    Fetch up to `max_tweets` tweets from the user's reverse_chronological timeline,
    resolving:
      - full text (note_tweet + retweets)
      - authors

    Returns a list of enriched tweet dicts (still raw-ish, with _full_text etc.).
    """
    url = f"https://api.x.com/2/users/{user_id}/timelines/reverse_chronological"

    headers = {
        "Authorization": f"Bearer {bearer_token}",
    }

    print("Fetching user timeline with start_time:", start_time)
    params = {
        "start_time": start_time,
        "tweet.fields": "author_id,text,public_metrics,referenced_tweets,note_tweet,created_at",
        "expansions": "author_id,referenced_tweets.id",
        "max_results": per_page,
    }

    all_enriched: List[Dict[str, Any]] = []
    next_token: Optional[str] = None

    while len(all_enriched) < max_tweets:
        if next_token:
            params["pagination_token"] = next_token
        else:
            params.pop("pagination_token", None)

        resp = requests.get(url, headers=headers, params=params)
        if resp.status_code != 200:
            raise RuntimeError(f"Request failed ({resp.status_code}): {resp.text}")

        page = resp.json()

        enriched = enrich_page_with_authors_and_full_text(page)
        if not enriched:
            break

        all_enriched.extend(enriched)

        meta = page.get("meta", {}) or {}
        next_token = meta.get("next_token")
        if not next_token:
            break

    return all_enriched[:max_tweets]


def tweet_to_yaml(tweet_dict):
    """
    Converts a normalized tweet (from normalize_tweet_for_llm) into minimal-token YAML.
    Uses default_flow_style=False to avoid braces and brackets.
    """
    return yaml.dump(
        tweet_dict, allow_unicode=True, default_flow_style=False, sort_keys=False
    ).strip()


URL_REGEX = re.compile(r"https?://\S+")


def enrich_page_with_authors_and_full_text(
    response: Dict[str, Any],
) -> List[Dict[str, Any]]:
    """
    Given a single X API response page, return a list of tweets where:
      - 'author' is attached from includes.users
      - '_full_text' is resolved:
          * note_tweet.text if present
          * if retweet: use original referenced tweet's (note_)text
          * else: text
      - '_is_retweet' is a boolean
      - '_retweet_source_id' is the original tweet id (if retweet)
    """
    data = response.get("data", [])
    includes = response.get("includes", {})

    users = includes.get("users", []) or []
    included_tweets = includes.get("tweets", []) or []

    user_by_id = {u["id"]: u for u in users if "id" in u}
    tweet_by_id = {t["id"]: t for t in included_tweets if "id" in t}

    def get_note_or_text(t: Dict[str, Any]) -> str:
        if isinstance(t.get("note_tweet"), dict):
            nt = t["note_tweet"]
            if isinstance(nt.get("text"), str):
                return nt["text"]
        return t.get("text", "") or ""

    enriched: List[Dict[str, Any]] = []

    for t in data:
        referenced = t.get("referenced_tweets", []) or []

        # detect retweet & find its source
        retweet_source = None
        retweet_source_id: Optional[str] = None
        is_retweet = False

        for ref in referenced:
            if ref.get("type") == "retweeted":
                is_retweet = True
                retweet_source_id = ref.get("id")
                if retweet_source_id:
                    retweet_source = tweet_by_id.get(retweet_source_id)
                break

        if retweet_source is not None:
            full_text = get_note_or_text(retweet_source)
        else:
            full_text = get_note_or_text(t)

        author = user_by_id.get(t.get("author_id"))

        # attach extra fields (prefixed with _ to avoid collisions)
        enriched.append(
            {
                **t,
                "author": author,
                "_full_text": full_text,
                "_is_retweet": is_retweet,
                "_retweet_source_id": retweet_source_id,
            }
        )

    return enriched


def normalize_tweet_for_llm(tweet: Dict[str, Any]) -> Dict[str, Any]:
    """
    Takes an enriched tweet (with author + _full_text) and returns a flat,
    YAML-friendly dict with short, stable fields.
    """
    text = tweet.get("_full_text") or ""
    urls = URL_REGEX.findall(text)
    clean_text = URL_REGEX.sub("", text).strip()

    author = tweet.get("author") or {}
    metrics = tweet.get("public_metrics", {}) or {}

    return {
        "id": tweet.get("id"),
        "author_username": author.get("username"),
        "author_display_name": author.get("name"),
        "text": clean_text,
        "links": urls,
        "likes": metrics.get("like_count", 0),
        "retweets": metrics.get("retweet_count", 0),
        "replies": metrics.get("reply_count", 0),
        "quotes": metrics.get("quote_count", 0),
        "bookmarks": metrics.get("bookmark_count", 0),
        "impressions": metrics.get("impression_count", 0),
        "is_retweet": bool(tweet.get("_is_retweet", False)),
        "retweet_source_id": tweet.get("_retweet_source_id"),
    }


def to_feed(tl):
    feed = ""
    for tweet in tl:
        feed += tweet_to_yaml(normalize_tweet_for_llm(tweet))
        feed += "\n\n"
    return feed
