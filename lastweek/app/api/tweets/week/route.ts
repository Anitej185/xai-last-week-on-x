import { NextResponse } from "next/server";
import { cookies } from "next/headers";

// Define interfaces for the tweet data structure
interface TweetAuthor {
  username: string;
}

interface TweetPublicMetrics {
  like_count: number;
  reply_count: number;
  retweet_count: number;
}

interface RawTweet {
  id: string;
  text?: string;
  _full_text?: string;
  author: TweetAuthor;
  created_at?: string;
  public_metrics: TweetPublicMetrics;
}

interface TweetsResponse {
  tweets: RawTweet[];
  user_full_name: string;
  user_id: string;
  username: string;
}

export async function GET() {
  // Check if user is authenticated
  const cookieStore = await cookies();
  const token = cookieStore.get("x_access_token");

  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const rawTweetsT = await fetch("https://19611bcbad0c.ngrok-free.app/fetch", {
    method: "POST",
    body: JSON.stringify({ access_token: token.value }),
    headers: {
      "Content-Type": "application/json",
    },
  }).then((res) => res.text());
  console.log("TEXT:", rawTweetsT);

  const { tweets, user_full_name, user_id, username }: TweetsResponse = JSON.parse(rawTweetsT);

  // Helper function to calculate time difference
  const getTimeAgo = (createdAt: string) => {
    const now = new Date();
    const tweetTime = new Date(createdAt);
    const diffInMs = now.getTime() - tweetTime.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      return `${diffInDays}d ago`;
    }
  };

  // Transform the raw tweet data to match the frontend interface
  const enrichedTweets = tweets.map((tweet) => ({
    id: tweet.id,
    text: tweet._full_text || tweet.text,
    author: `@${tweet.author.username}`,
    date: tweet.created_at ? getTimeAgo(tweet.created_at) : "Recently",
    likes: tweet.public_metrics.like_count,
    replies: tweet.public_metrics.reply_count,
    retweets: tweet.public_metrics.retweet_count,
  }));

  return NextResponse.json({
    tweets: enrichedTweets,
    username,
    user_full_name,
    user_id,
  });
}
