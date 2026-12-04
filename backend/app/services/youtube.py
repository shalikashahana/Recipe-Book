"""YouTube URL/ID parsing and videos.list verification for admin video overrides."""

from __future__ import annotations

import re
from typing import Any
from urllib.parse import parse_qs, urlparse

import httpx
from fastapi import HTTPException, status

from app.core.config import settings

YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
YOUTUBE_VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos"


def extract_youtube_id(raw_value: str) -> str:
    """Extract and strictly validate an 11-character YouTube video ID from a URL or ID."""
    cleaned = raw_value.strip()
    if YOUTUBE_ID_RE.match(cleaned):
        return cleaned

    try:
        parsed = urlparse(cleaned)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid YouTube URL or video ID.",
        ) from exc

    host = (parsed.netloc or "").lower()
    candidate = ""

    if host in ("youtu.be", "www.youtu.be"):
        candidate = parsed.path.lstrip("/").split("/")[0]
    elif "youtube.com" in host or "youtube-nocookie.com" in host:
        if parsed.path == "/watch":
            candidate = (parse_qs(parsed.query).get("v") or [""])[0]
        elif parsed.path.startswith(("/embed/", "/shorts/", "/v/")):
            parts = [p for p in parsed.path.split("/") if p]
            if len(parts) >= 2:
                candidate = parts[1]

    if not YOUTUBE_ID_RE.match(candidate):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract a valid 11-character YouTube video ID.",
        )

    return candidate


async def verify_youtube_video(youtube_id: str) -> dict[str, Any]:
    """
    Verify via YouTube Data API videos.list that the video exists, is public,
    and allows embedding. Never logs YOUTUBE_API_KEY.
    """
    api_key = settings.youtube_api_key
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="YOUTUBE_API_KEY is not configured on the backend.",
        )

    params = {
        "key": api_key,
        "part": "snippet,status",
        "id": youtube_id,
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(YOUTUBE_VIDEOS_URL, params=params)

    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to verify video with YouTube Data API.",
        )

    items = resp.json().get("items") or []
    if not items:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="YouTube video not found.",
        )

    vid = items[0]
    status_obj = vid.get("status") or {}
    snippet = vid.get("snippet") or {}

    if status_obj.get("privacyStatus") != "public":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only public YouTube videos can be saved.",
        )
    if not status_obj.get("embeddable", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This YouTube video does not allow embedding.",
        )

    return {
        "youtube_id": youtube_id,
        "title": str(snippet.get("title") or "Recipe Tutorial").strip(),
        "channel": str(snippet.get("channelTitle") or "YouTube").strip(),
        "language": str(snippet.get("defaultAudioLanguage") or "en")[:10] or "en",
    }
