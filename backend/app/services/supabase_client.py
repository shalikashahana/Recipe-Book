"""Singleton Supabase service client for Recipe Book backend."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import HTTPException, status
from supabase import Client, create_client

from app.core.config import settings

logger = logging.getLogger("recipe_book.supabase")

_supabase_client: Client | None = None
_warned_unconfigured = False


def get_supabase_client() -> Client | None:
    """
    Create and cache a singleton Supabase service client.

    Returns None instead of crashing when SUPABASE_URL or SUPABASE_SERVICE_KEY
    is missing so /health and non-database endpoints keep running.
    Never logs credential values.
    """
    global _supabase_client, _warned_unconfigured

    if _supabase_client is not None:
        return _supabase_client

    url = settings.supabase_url
    key = settings.supabase_service_key

    if not url or not key:
        if not _warned_unconfigured:
            logger.warning(
                "Supabase is not configured (SUPABASE_URL or SUPABASE_SERVICE_KEY missing). "
                "Recipe and search routes will return 503 until configured."
            )
            _warned_unconfigured = True
        return None

    try:
        _supabase_client = create_client(url, key)
        logger.info("Supabase client initialized successfully.")
        return _supabase_client
    except Exception:
        logger.warning(
            "Failed to initialize Supabase client from environment configuration."
        )
        return None


def require_supabase() -> Client:
    """FastAPI dependency that ensures Supabase is configured or returns a clear 503."""
    client = get_supabase_client()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Kitchen database is not connected yet. "
                "Add SUPABASE_URL and SUPABASE_SERVICE_KEY to backend/.env."
            ),
        )
    return client


def raise_database_error(exc: Exception) -> None:
    """Translate Supabase/PostgREST failures into safe 503 messages without leaking internals."""
    logger.warning("Database query failed: %s", type(exc).__name__)
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=(
            "Unable to reach the recipe database right now. "
            "Check that backend/db/schema.sql has been run and try again."
        ),
    ) from exc


def reset_supabase_client_for_tests() -> None:
    """Helper to reset cached singleton state during automated tests."""
    global _supabase_client, _warned_unconfigured
    _supabase_client = None
    _warned_unconfigured = False


# Re-export Any cleanly for consumers needing response type hints
__all__ = [
    "Any",
    "Client",
    "get_supabase_client",
    "require_supabase",
    "raise_database_error",
    "reset_supabase_client_for_tests",
]
