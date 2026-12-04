"""Public fuzzy search endpoints (/search and /search/suggest) backed by pg_trgm RPC."""

from __future__ import annotations

import math
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from supabase import Client

from app.models.recipes import SearchResponse, SearchSuggestionItem, SuggestResponse
from app.routes.recipes import serialize_recipe_list_item, set_public_cache_headers
from app.services.supabase_client import raise_database_error, require_supabase

router = APIRouter(tags=["search"])


def _clean_search_query(raw_q: str) -> str:
    """Trim whitespace and enforce min 2 / max 80 characters."""
    cleaned = " ".join(raw_q.split())
    if len(cleaned) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Search query must contain at least 2 characters.",
        )
    if len(cleaned) > 80:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Search query must be 80 characters or fewer.",
        )
    return cleaned


def _matches_filters(
    row: dict[str, Any],
    *,
    category: str | None,
    cuisine: str | None,
    diet: Literal["veg", "non-veg"] | None,
    max_time: int | None,
    difficulty: Literal["easy", "medium", "hard"] | None,
    healthy_only: bool,
) -> bool:
    """Apply optional filter constraints while keeping trigram relevance order intact."""
    if category and category.strip() and row.get("category") != category.strip():
        return False
    if cuisine and cuisine.strip() and row.get("cuisine") != cuisine.strip():
        return False
    if diet is not None and row.get("diet_type") != diet:
        return False
    if difficulty is not None and row.get("difficulty") != difficulty:
        return False
    if max_time is not None:
        total_min = int(
            row.get(
                "total_minutes",
                int(row.get("prep_minutes", 0)) + int(row.get("cook_minutes", 0)),
            )
        )
        if total_min > max_time:
            return False
    if healthy_only and not bool(row.get("has_healthy_version", False)):
        return False
    return True


@router.get("/search", response_model=SearchResponse)
async def search_recipes_endpoint(
    response: Response,
    q: str = Query(..., min_length=2, max_length=80, description="Search dish, ingredient, cuisine, or tag"),
    page: int = Query(1, ge=1, le=1000),
    page_size: int = Query(24, ge=1, le=48),
    category: str | None = Query(None, max_length=60),
    cuisine: str | None = Query(None, max_length=60),
    diet: Literal["veg", "non-veg"] | None = Query(None),
    max_time: int | None = Query(None, ge=1, le=600),
    difficulty: Literal["easy", "medium", "hard"] | None = Query(None),
    healthy_only: bool = Query(False),
    client: Client = Depends(require_supabase),
) -> SearchResponse:
    """Search published recipes via Postgres search_recipes(q) RPC with optional filters."""
    set_public_cache_headers(response)
    cleaned_q = _clean_search_query(q)

    try:
        # Parameterized RPC call — never concatenates SQL strings
        result = client.rpc("search_recipes", {"q": cleaned_q}).execute()
    except HTTPException:
        raise
    except Exception as exc:
        raise_database_error(exc)

    all_rows = result.data or []
    filtered_rows = [
        row
        for row in all_rows
        if _matches_filters(
            row,
            category=category,
            cuisine=cuisine,
            diet=diet,
            max_time=max_time,
            difficulty=difficulty,
            healthy_only=healthy_only,
        )
    ]

    total = len(filtered_rows)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    offset = (page - 1) * page_size
    page_rows = filtered_rows[offset : offset + page_size]

    return SearchResponse(
        query=cleaned_q,
        items=[serialize_recipe_list_item(row) for row in page_rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/search/suggest", response_model=SuggestResponse)
async def suggest_recipes_endpoint(
    response: Response,
    q: str = Query(..., min_length=2, max_length=80),
    client: Client = Depends(require_supabase),
) -> SuggestResponse:
    """Return up to 6 fast typeahead recipe suggestions ordered by trigram score."""
    set_public_cache_headers(response)
    cleaned_q = _clean_search_query(q)

    try:
        result = client.rpc("search_recipes", {"q": cleaned_q}).limit(6).execute()
    except HTTPException:
        raise
    except Exception as exc:
        raise_database_error(exc)

    rows = (result.data or [])[:6]
    suggestions = [
        SearchSuggestionItem(
            slug=str(row["slug"]),
            title=str(row["title"]),
            image_url=str(row.get("image_url") or ""),
            accent_color=str(row.get("accent_color") or "--color-accent"),
            emoji=str(row.get("emoji") or "🍽️"),
            category=str(row["category"]),
            cuisine=str(row["cuisine"]),
        )
        for row in rows
    ]

    return SuggestResponse(query=cleaned_q, suggestions=suggestions)
