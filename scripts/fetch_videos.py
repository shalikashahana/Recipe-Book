"""
Fetch and cache YouTube tutorial videos ONCE per published recipe into Supabase `recipe_videos`.

Never runs during visitor page views. Uses YouTube Data API v3 (`search.list` + batched `videos.list`)
and stores only metadata (youtube_id, title, channel, language, is_primary, fetched_at).

Usage (from repository root):
    backend\\venv\\Scripts\\python.exe scripts/fetch_videos.py --dry-run
    backend\\venv\\Scripts\\python.exe scripts/fetch_videos.py --limit 5
    backend\\venv\\Scripts\\python.exe scripts/fetch_videos.py --slug chicken-biryani --refresh
    backend\\venv\\Scripts\\python.exe scripts/fetch_videos.py --lang en,ta,hi
"""

from __future__ import annotations

import argparse
import math
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_ENV_FILE = ROOT_DIR / "backend" / ".env"

YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"
YOUTUBE_VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos"

# Duration bounds: 3 minutes (180s) to 30 minutes (1800s)
MIN_DURATION_SECONDS = 180
MAX_DURATION_SECONDS = 1800

ISO_DURATION_RE = re.compile(
    r"^PT(?:(?P<hours>\d+)H)?(?:(?P<minutes>\d+)M)?(?:(?P<seconds>\d+)S)?$"
)


class QuotaExceededError(RuntimeError):
    """Raised when YouTube Data API v3 returns a daily quota limit error."""


def parse_iso8601_duration(duration_str: str) -> int:
    """Convert YouTube ISO-8601 duration (e.g. 'PT12M34S') into total seconds."""
    if not duration_str:
        return 0
    match = ISO_DURATION_RE.match(duration_str.strip())
    if not match:
        return 0
    hours = int(match.group("hours") or 0)
    minutes = int(match.group("minutes") or 0)
    seconds = int(match.group("seconds") or 0)
    return hours * 3600 + minutes * 60 + seconds


def score_video(
    *,
    video: dict[str, Any],
    search_rank: int,
    recipe_title: str,
) -> float:
    """
    Rank a filtered YouTube tutorial candidate cleanly and transparently:
      1. Search relevance order (earlier search result = higher score)
      2. Dish title match in video title
      3. View count on a log10 scale
      4. Like-to-view ratio when statistics are available
      5. Sweet-spot duration bonus (5 to 20 minutes)
    """
    snippet = video.get("snippet") or {}
    stats = video.get("statistics") or {}
    duration_sec = parse_iso8601_duration(
        (video.get("contentDetails") or {}).get("duration", "")
    )

    # 1. Search relevance (rank 0 gets +3.0, rank 9 gets +0.3)
    relevance_score = max(0.0, (10 - search_rank) * 0.3)

    # 2. Title match bonus
    video_title_lower = str(snippet.get("title") or "").lower()
    recipe_words = [w for w in recipe_title.lower().split() if len(w) >= 3]
    matched_words = sum(1 for w in recipe_words if w in video_title_lower)
    title_score = (matched_words / max(1, len(recipe_words))) * 2.5

    # 3. View count (log10 scale, capped reasonably)
    views = int(stats.get("viewCount") or 0)
    view_score = min(3.0, math.log10(max(1, views)) * 0.45)

    # 4. Like ratio bonus when likes are public
    likes = int(stats.get("likeCount") or 0)
    like_score = 0.0
    if views > 0 and likes > 0:
        ratio = min(0.10, likes / views)
        like_score = ratio * 15.0  # up to +1.5

    # 5. Sweet-spot duration bonus (5 to 20 minutes)
    duration_bonus = 1.0 if 300 <= duration_sec <= 1200 else 0.0

    return round(
        relevance_score + title_score + view_score + like_score + duration_bonus,
        4,
    )


def load_credentials() -> tuple[str, str, str]:
    """Load YOUTUBE_API_KEY, SUPABASE_URL, and SUPABASE_SERVICE_KEY without logging values."""
    try:
        from dotenv import load_dotenv
    except ImportError as exc:
        raise RuntimeError(
            "python-dotenv is missing. Run with backend/venv Python."
        ) from exc

    if BACKEND_ENV_FILE.is_file():
        load_dotenv(BACKEND_ENV_FILE, override=False)

    yt_key = os.getenv("YOUTUBE_API_KEY", "").strip()
    sb_url = os.getenv("SUPABASE_URL", "").strip()
    sb_key = os.getenv("SUPABASE_SERVICE_KEY", "").strip()

    if not yt_key:
        raise RuntimeError(
            "YOUTUBE_API_KEY is missing in backend/.env. Add it before running fetch_videos.py."
        )
    if not sb_url or not sb_key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_SERVICE_KEY are required in backend/.env."
        )

    return yt_key, sb_url, sb_key


def _check_youtube_error(resp: httpx.Response) -> None:
    """Detect quota exhaustion cleanly without exposing API keys."""
    if resp.status_code == 200:
        return

    try:
        payload = resp.json()
        reasons = [
            err.get("reason", "")
            for err in (payload.get("error") or {}).get("errors", [])
        ]
        message = (payload.get("error") or {}).get("message", f"HTTP {resp.status_code}")
    except Exception:
        reasons = []
        message = f"HTTP {resp.status_code}"

    if resp.status_code == 403 and any(
        r in ("quotaExceeded", "dailyLimitExceeded") for r in reasons
    ):
        raise QuotaExceededError("YouTube Data API daily quota exceeded.")

    raise RuntimeError(f"YouTube API error: {message}")


def search_and_rank_videos(
    *,
    http: httpx.Client,
    api_key: str,
    recipe_title: str,
    language: str,
) -> list[dict[str, Any]]:
    """Run search.list + one batched videos.list call, filter, and return ranked candidates."""
    search_params = {
        "key": api_key,
        "part": "snippet",
        "q": f"{recipe_title} recipe",
        "type": "video",
        "videoEmbeddable": "true",
        "videoSyndicated": "true",
        "safeSearch": "strict",
        "relevanceLanguage": language,
        "maxResults": 10,
    }
    search_resp = http.get(YOUTUBE_SEARCH_URL, params=search_params)
    _check_youtube_error(search_resp)

    search_items = search_resp.json().get("items") or []
    ordered_ids: list[str] = []
    rank_by_id: dict[str, int] = {}

    for idx, item in enumerate(search_items):
        vid_id = (item.get("id") or {}).get("videoId")
        if vid_id and vid_id not in rank_by_id:
            ordered_ids.append(vid_id)
            rank_by_id[vid_id] = idx

    if not ordered_ids:
        return []

    # One batched videos.list call (~1 quota unit)
    videos_params = {
        "key": api_key,
        "part": "snippet,contentDetails,statistics,status",
        "id": ",".join(ordered_ids),
    }
    videos_resp = http.get(YOUTUBE_VIDEOS_URL, params=videos_params)
    _check_youtube_error(videos_resp)

    candidates: list[tuple[float, dict[str, Any]]] = []
    for vid in videos_resp.json().get("items") or []:
        vid_id = vid.get("id")
        if not vid_id:
            continue

        status_obj = vid.get("status") or {}
        snippet = vid.get("snippet") or {}
        duration_sec = parse_iso8601_duration(
            (vid.get("contentDetails") or {}).get("duration", "")
        )

        # Strict quality filters
        if not status_obj.get("embeddable", False):
            continue
        if status_obj.get("privacyStatus") != "public":
            continue
        if snippet.get("liveBroadcastContent", "none") != "none":
            continue
        if "#shorts" in str(snippet.get("title") or "").lower():
            continue
        if not (MIN_DURATION_SECONDS <= duration_sec <= MAX_DURATION_SECONDS):
            continue

        rank = rank_by_id.get(vid_id, 10)
        sc = score_video(video=vid, search_rank=rank, recipe_title=recipe_title)
        candidates.append(
            (
                sc,
                {
                    "youtube_id": vid_id,
                    "title": str(snippet.get("title") or "").strip(),
                    "channel": str(snippet.get("channelTitle") or "YouTube").strip(),
                    "language": language,
                },
            )
        )

    candidates.sort(key=lambda pair: pair[0], reverse=True)
    return [item for _, item in candidates]


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Fetch and cache YouTube tutorial videos for published recipes."
    )
    parser.add_argument("--limit", type=int, default=None, help="Max recipes per run")
    parser.add_argument("--slug", type=str, default=None, help="Fetch for one recipe slug")
    parser.add_argument(
        "--refresh",
        action="store_true",
        help="Refetch recipes that already have cached videos",
    )
    parser.add_argument(
        "--lang",
        type=str,
        default="en",
        help="Comma-separated language codes (default: en)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print planned work and estimated quota cost without calling YouTube API",
    )
    args = parser.parse_args()

    languages = [lang.strip().lower() for lang in args.lang.split(",") if lang.strip()]
    if not languages:
        languages = ["en"]

    try:
        yt_key, sb_url, sb_key = load_credentials()
    except Exception as exc:
        print(f"Configuration error: {exc}", file=sys.stderr)
        return 1

    from supabase import create_client

    sb = create_client(sb_url, sb_key)

    query = (
        sb.table("recipes")
        .select("id,slug,title")
        .eq("status", "published")
        .order("title", desc=False)
    )
    if args.slug:
        query = query.eq("slug", args.slug.strip())

    recipes = query.execute().data or []
    if not recipes:
        print("No matching published recipes found.")
        return 0

    existing_ids_resp = sb.table("recipe_videos").select("recipe_id").execute()
    recipes_with_videos = {
        row["recipe_id"] for row in (existing_ids_resp.data or []) if row.get("recipe_id")
    }

    target_recipes = [
        r
        for r in recipes
        if args.refresh or r["id"] not in recipes_with_videos
    ]
    if args.limit is not None and args.limit > 0:
        target_recipes = target_recipes[: args.limit]

    est_units = len(target_recipes) * len(languages) * 101
    print(
        f"Recipes to process: {len(target_recipes)} "
        f"(languages: {', '.join(languages)}). "
        f"Estimated YouTube quota cost: ~{est_units} units."
    )

    if args.dry_run or not target_recipes:
        for r in target_recipes:
            print(f"  [DRY RUN] Would search '{r['title']} recipe' ({r['slug']})")
        return 0

    summary_rows: list[tuple[str, str, str]] = []
    completed = 0

    with httpx.Client(timeout=15.0) as http:
        try:
            for recipe in target_recipes:
                all_ranked: list[dict[str, Any]] = []
                seen_yt_ids: set[str] = set()

                for lang in languages:
                    ranked = search_and_rank_videos(
                        http=http,
                        api_key=yt_key,
                        recipe_title=recipe["title"],
                        language=lang,
                    )
                    for item in ranked:
                        if item["youtube_id"] not in seen_yt_ids:
                            seen_yt_ids.add(item["youtube_id"])
                            all_ranked.append(item)

                chosen = all_ranked[:3]
                if not chosen:
                    summary_rows.append((recipe["title"], "(no suitable video found)", "-"))
                    completed += 1
                    continue

                now_iso = datetime.now(timezone.utc).isoformat()
                if args.refresh:
                    sb.table("recipe_videos").delete().eq("recipe_id", recipe["id"]).execute()

                rows_to_insert = []
                for idx, vid in enumerate(chosen):
                    rows_to_insert.append(
                        {
                            "recipe_id": recipe["id"],
                            "youtube_id": vid["youtube_id"],
                            "title": vid["title"],
                            "channel": vid["channel"],
                            "language": vid["language"],
                            "is_primary": idx == 0,
                            "fetched_at": now_iso,
                        }
                    )

                sb.table("recipe_videos").upsert(
                    rows_to_insert, on_conflict="recipe_id,youtube_id"
                ).execute()

                summary_rows.append(
                    (recipe["title"], chosen[0]["title"][:48], chosen[0]["channel"])
                )
                completed += 1
        except QuotaExceededError:
            print(
                f"\nYouTube API quota exceeded after {completed} recipes. "
                "Run this script again tomorrow to continue where it left off.",
                file=sys.stderr,
            )

    print("\nSummary:")
    print(f"{'Recipe':<32} | {'Primary Video':<48} | {'Channel'}")
    print("-" * 105)
    for rec_title, vid_title, channel in summary_rows:
        print(f"{rec_title[:32]:<32} | {vid_title:<48} | {channel}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
