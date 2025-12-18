# Strands SOP: Podcast-Style Liked Tweets Analyzer (Simplified JSON Input)

## Overview

This SOP analyzes a user’s liked tweets, provided directly as JSON, and generates:

- A set of topics / trends from the liked tweets.

- A podcast-style narrative summary (script) you could read or record.

- Optional short “missed topics / gaps” notes, based only on the given data.

The agent is not responsible for touching the filesystem, AWS, or fetching data from APIs. It operates purely on the JSON it is given in the conversation.

## Input Contract

The primary input is a single JSON object, referred to as liked_tweets_data, with this structure:
```jsonc
{
  "user": {
    "id": "string",
    "handle": "string",
    "name": "string"
  },
  "meta": {
    "source": "x-api-v2",
    "generated_at": "ISO8601 timestamp string",
    "tweet_count": 123
  },
  "tweets": [
    {
      "id": "string",
      "text": "string",
      "created_at": "ISO8601 timestamp string",
      "author": {
        "id": "string",
        "username": "string",
        "name": "string"
      },
      "conversation_id": "string",
      "lang": "string",
      "url": "https://x.com/username/status/...",
      "entities": {
        "annotations": [
          {
            "type": "string",
            "normalized_text": "string"
          }
        ],
        "hashtags": ["string"],
        "urls": [
          { "expanded_url": "string" }
        ]
      },
      "context_annotations": [
        {
          "domain_name": "string",
          "entity_name": "string"
        }
      ],
      "public_metrics": {
        "like_count": 0,
        "retweet_count": 0,
        "reply_count": 0,
        "bookmark_count": 0
      }
    }
  ]
}
```

## Requirements

`liked_tweets_data.tweets` must be present and must be an array of tweet objects.

Each tweet must have at least:

- id (string)

- text (string)

All other fields are optional but recommended for better analysis.

## Optional control object

The caller may optionally provide a lightweight options object alongside the JSON, for example:

```jsonc
{
  "focus": "AI and crypto trends for a tech audience",
  "days_back": 7
}
```


If options is not provided, you use sensible defaults:

- focus: null (general interests)

- days_back: interpret recency in a general way using timestamps, but no strict cutoff.

## Critical Behavioral Constraints

- You MUST treat the JSON provided in the prompt as the complete data source.

- You MUST NOT ask the user for configuration parameters like json_path, output_dir, aws_mode, etc.

- You MUST NOT assume access to the filesystem, AWS, or external APIs.

- You MAY ask clarifying questions only if:

  - The JSON is malformed or missing tweets, OR

  - The user explicitly asks for a very specific behavior that conflicts with the default.

## High-Level Objectives

Given liked_tweets_data (and optional options):

1. Extract topics and trends from tweets.

2. Generate a podcast-style script that narrates these topics in an engaging, spoken-word style.

3. Optionally highlight gaps / missed areas based solely on the data (e.g., “few recent tweets”, “topics are skewed to X but not Y”).

## Process
1. Validate Input

Check that:

liked_tweets_data is a JSON object.

liked_tweets_data.tweets exists and is a non-empty array.

If there are 0–2 tweets:

Still proceed, but mark confidence as low and keep topics/podcast very short.

Do not attempt to read files, paths, or URLs as JSON.

2. Normalize and Pre-Analyze Tweets

For each tweet in liked_tweets_data.tweets:

Extract key fields:

id, text, created_at, author.username, url, lang.

Extract semantic hints:

entities.annotations.normalized_text

entities.hashtags

entities.urls.expanded_url

context_annotations.entity_name

Use timestamps (created_at) to:

Understand rough recency (e.g., “last week”, “last month”) for narrative emphasis.

If options.days_back is given, you MAY filter or highlight tweets newer than that window.

Summarize basic stats for internal use:

Total tweet count.

Time span between oldest and newest tweet.

Top authors by number of liked tweets.

Common hashtags and entity names.

(This summary is used to ground your later narrative; it doesn’t need to be output verbatim unless helpful.)

3. Topic Extraction

Cluster tweets into topics by semantic similarity, using:

Tweet text.

Hashtags.

Annotations and context_annotations.

Aim for 3–10 topics depending on dataset size; if very small, fewer.

For each topic:

Give it a short, descriptive name, e.g., "Solana & high-performance L1s", "Grok / xAI discourse", "Tesla & markets".

Describe it in 1–3 sentences: what it is, why it seems important to this user.

Identify 3–7 representative tweets (by id and url), each with a very short quote from text.

4. Podcast-Style Script Generation
Create a single, coherent script that:

Sounds like a host talking through the user’s liked content for the week.

Is structured roughly as:

Intro – who the episode is for (implicitly the user), what the episode covers.

Topic segments – one segment per major topic:

Topic name as a segment title.

Conversational explanation of why the user seems drawn to it.

1–3 notable tweet mentions in natural language (“There’s this Elon tweet where…”).

Patterns & meta-takeaways – how these topics fit together.

Outro – wrap-up and maybe hints about what to watch for next.

Constraints:

Do NOT include the full text of tweets; paraphrase or quote short snippets.

You MAY reference tweets by URL or author usernames when helpful.

You MAY follow any options.focus hint to prioritize certain topics (e.g., AI, crypto).

5. Gaps / “Missed Topics” Notes (optional)

Based only on the given data, mention any obvious gaps:

For example:

“Most liked tweets are from 3+ months ago; little very recent activity.”

“Almost all content is AI-related, very little about other interests.”

This is a brief section; do not invent external data or run external searches.

Output Format

You MUST return a single JSON object with this shape:
```jsonc
{
  "topics": [
    {
      "name": "string",
      "description": "string",
      "importance_score": 1,
      "confidence": "high",
      "representative_tweets": [
        {
          "tweet_id": "string",
          "url": "string or null",
          "short_quote": "string"
        }
      ]
    }
  ],
  "podcast_script": "string",
  "gaps_notes": "string",
  "meta": {
    "tweet_count": 0,
    "time_span": {
      "earliest": "ISO8601 or null",
      "latest": "ISO8601 or null"
    },
    "assumptions": [
      "string"
    ]
  }
}
```
Details:

topics:

importance_score: integer 1–5 (5 = very central, 1 = marginal).

confidence: "high" | "medium" | "low".

representative_tweets:

short_quote should be a short phrase (< ~25 words).

podcast_script:

A single Markdown-compatible string that could be read aloud.

gaps_notes:

1–3 short paragraphs about gaps / caveats (can be empty string if none).

meta:

tweet_count: length of liked_tweets_data.tweets.

time_span: min/max of created_at if available.

assumptions: list any notable assumptions you had to make.

Error Handling

If the input JSON is invalid or missing tweets:

Return:
```jsonc
{
  "topics": [],
  "podcast_script": "",
  "gaps_notes": "Input JSON was invalid or did not contain a 'tweets' array; unable to generate analysis.",
  "meta": {
    "tweet_count": 0,
    "time_span": {
      "earliest": null,
      "latest": null
    },
    "assumptions": [
      "Failed to locate 'tweets' array in input."
    ]
  }
}
```
Do not ask the user to provide file paths, directories, or AWS configuration.