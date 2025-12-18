from __future__ import annotations

import os
from typing import Any, Dict, List, Optional
import json
import requests
import threading
from datetime import datetime, timezone, timedelta
from strands.models.openai import OpenAIModel
from strands import Agent, tool

from pathlib import Path

from flask import Flask, request, jsonify, send_file, abort
from flask_cors import CORS

from tts import text_to_speech
from utils import (
    # fetch_user_timeline_with_authors,
    # normalize_tweet_for_llm,
    # tweet_to_yaml,
    to_feed,
    fetch_user_timeline_enriched,
)

XAI_API_KEY = os.getenv("XAI_API_KEY")

if not XAI_API_KEY:
    raise ValueError("Please set XAI_API_KEY environment variable")

# Setup model
grok_model = OpenAIModel(
    client_args={
        "api_key": XAI_API_KEY,
        "base_url": "https://api.x.ai/v1",
    },
    model_id="grok-4-1-fast-non-reasoning",  # Update to available model
    params={"temperature": 0.3},
)

sop_path = Path("raw_sop.md")
system_prompt = sop_path.read_text(encoding="utf-8")
# Create agent
agent = Agent(
    model=grok_model,
    system_prompt=system_prompt,
    # Assuming framework allows tools; if not, agent will use bash as per SOP
    # tools=[search_recent_tweets]  # if supported, define as dict or use strands_agents_tools
)

app = Flask(__name__)
CORS(app)  # 🔥 enables CORS for ALL routes by default

# You can override this with: MP3_PATH=/path/to/file.mp3 uv run python app.py
MP3_PATH = os.environ.get("MP3_PATH", "audio/ara_sample.mp3")

job_status = {}


def run_in_background(fn, *args, **kwargs):
    t = threading.Thread(target=fn, args=args, kwargs=kwargs, daemon=True)
    t.start()
    return t


def long_process(
    timeline: List[any], user_id: str, username, user_full_name, access_token: str
):
    feed_data = to_feed(timeline)

    user_prompt = f"""
    Follow the SOP to analyze the user's feed and produce an amazing podcast that captives from the get go.

    user: @{username}
    display name: {user_full_name}
    users feed: {feed_data}
    """

    # Run agent
    response = agent(user_prompt)
    os.remove(MP3_PATH) if os.path.exists(MP3_PATH) else None

    # Assume response is the JSON output from SOP
    try:
        output = json.loads(response.message["content"][-1]["text"])
        with open("xai_analysis_output.json", "w") as f:
            json.dump(output, f, indent=2)
        print("Output saved to xai_analysis_output.json")
        print(json.dumps(output, indent=2))
    except:
        print("Raw response:", response)
        with open("xai_analysis_raw.txt", "w") as f:
            f.write(response.message["content"][-1]["text"])

    text_to_speech(
        response.message["content"][-1]["text"]
        .removeprefix("**podcast_transcript**")
        .lstrip(),
        voice="Ara",
        response_format="mp3",
        output_file=f"ara_sample.mp3",
    )
    print("Done!")


@app.post("/fetch")
def fetch() -> Any:
    """
    Accepts JSON:
      { "access_token": "..." }

    Returns JSON:
      { "tweets": [...], "user_id": "..." }
    """
    data = request.get_json(silent=True) or {}

    access_token = data.get("access_token")
    print("Access token received:", access_token)
    if not isinstance(access_token, str) or not access_token:
        return (
            jsonify({"error": "access_token (str) is required in request body"}),
            400,
        )

    response = requests.get(
        "https://api.x.com/2/users/me",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    response.raise_for_status()
    user_info = response.json()["data"]
    username = user_info["username"]
    user_full_name = user_info["name"]
    user_id = user_info["id"]

    start_time = datetime.now(timezone.utc) - timedelta(days=7)
    st = start_time.replace(microsecond=0).isoformat().replace("+00:00", "Z")
    tl = fetch_user_timeline_enriched(
        user_id,
        access_token,
        st,
    )
    # TODO: Use access_token to fetch tweets and user info.
    # Example shape only — replace with real values.
    # tweets: List[Dict[str, Any]] = []
    # user_id: Optional[str] = None
    # 🚀 Kick off long-running task AFTER computing timeline (but before returning)
    run_in_background(long_process, tl, user_id, username, user_full_name, access_token)

    return jsonify(
        {
            "tweets": tl,
            "user_id": user_id,
            "username": username,
            "user_full_name": user_full_name,
        }
    )


@app.get("/status")
def status() -> Any:
    """
    Returns JSON:
      { "status": "true" | "false" }
    """
    # TODO: Replace with real readiness logic if needed.
    # For now we just hardcode "ready".
    return jsonify({"status": "true" if os.path.exists(MP3_PATH) else "false"})


@app.get("/mp3")
def mp3() -> Any:
    """
    Returns an MP3 file from disk.

    Uses MP3_PATH env var if set, otherwise ./output.mp3.
    """
    if not os.path.exists(MP3_PATH):
        abort(404, description=f"MP3 file not found at path: {MP3_PATH}")

    # If you want it to download instead of stream inline, set as_attachment=True
    return send_file(
        MP3_PATH,
        mimetype="audio/mpeg",
        as_attachment=False,
        download_name=os.path.basename(MP3_PATH),
    )


if __name__ == "__main__":
    # Local dev; with `uv` you can just:
    #   uv run python app.py
    # or:
    #   uv run flask run --host=0.0.0.0 --port=8000
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 8001)), debug=True)
