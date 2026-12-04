"""Public read-only recipe browsing endpoints (/recipes, /recipes/{slug}, /categories)."""

from __future__ import annotations

from datetime import datetime, timezone
import math
from collections import Counter
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response, status
from supabase import Client

from app.models.recipes import (
    AdminSetVideoRequest,
    CategoriesResponse,
    CategoryCountItem,
    IngredientOut,
    RecipeDetailOut,
    RecipeListItem,
    RecipeListResponse,
    RecipeVersionOut,
    RecipeVideoOut,
    StepOut,
)
from app.services.auth import require_admin
from app.services.supabase_client import raise_database_error, require_supabase
from app.services.youtube import extract_youtube_id, verify_youtube_video

router = APIRouter(tags=["recipes"])

PUBLIC_CACHE_HEADER = "public, max-age=60, stale-while-revalidate=300"


def set_public_cache_headers(response: Response) -> None:
    """Attach short HTTP caching headers for public read-only recipe GET routes."""
    response.headers["Cache-Control"] = PUBLIC_CACHE_HEADER


def _extract_tags(row: dict[str, Any]) -> list[str]:
    """Normalize tags from either RPC text[] or nested recipe_tags join payload."""
    raw_tags = row.get("tags")
    if isinstance(raw_tags, list):
        return sorted({str(t).strip() for t in raw_tags if str(t).strip()})

    joined_tags = row.get("recipe_tags")
    if isinstance(joined_tags, list):
        names = []
        for entry in joined_tags:
            tag_obj = entry.get("tags") if isinstance(entry, dict) else None
            if isinstance(tag_obj, dict) and tag_obj.get("name"):
                names.append(str(tag_obj["name"]).strip())
        return sorted(set(names))

    return []


def serialize_recipe_list_item(row: dict[str, Any]) -> RecipeListItem:
    """Map a Postgres row or search_recipes RPC record to a RecipeListItem."""
    if "has_healthy_version" in row:
        has_healthy = bool(row["has_healthy_version"])
    else:
        versions = row.get("recipe_versions") or []
        has_healthy = any(
            isinstance(v, dict) and v.get("version_type") == "healthy"
            for v in versions
        )

    prep_min = int(row.get("prep_minutes", 0))
    cook_min = int(row.get("cook_minutes", 0))
    total_min = int(row.get("total_minutes", prep_min + cook_min))

    return RecipeListItem(
        id=str(row["id"]),
        slug=str(row["slug"]),
        title=str(row["title"]),
        description=str(row["description"]),
        cuisine=str(row["cuisine"]),
        category=str(row["category"]),
        diet_type=row["diet_type"],
        difficulty=row["difficulty"],
        prep_minutes=prep_min,
        cook_minutes=cook_min,
        total_minutes=total_min,
        servings=int(row["servings"]),
        image_url=str(row.get("image_url") or ""),
        accent_color=str(row.get("accent_color") or "--color-accent"),
        emoji=str(row.get("emoji") or "🍽️"),
        has_healthy_version=has_healthy,
        tags=_extract_tags(row),
        created_at=row["created_at"],
    )


@router.get("/recipes/{recipe_id}/videos", response_model=list[RecipeVideoOut])
async def get_recipe_videos(
    response: Response,
    recipe_id: str = Path(..., min_length=1, max_length=64),
    client: Client = Depends(require_supabase),
) -> list[RecipeVideoOut]:
    """Return cached YouTube tutorial videos for a published recipe (primary first)."""
    set_public_cache_headers(response)

    try:
        recipe_check = (
            client.table("recipes")
            .select("id")
            .eq("id", recipe_id)
            .eq("status", "published")
            .maybe_single()
            .execute()
        )
        if not recipe_check or not recipe_check.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Recipe not found.",
            )

        videos_resp = (
            client.table("recipe_videos")
            .select("id,youtube_id,title,channel,language,is_primary,fetched_at")
            .eq("recipe_id", recipe_id)
            .order("is_primary", desc=True)
            .execute()
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise_database_error(exc)

    return [
        RecipeVideoOut(
            id=str(vid["id"]),
            youtube_id=str(vid["youtube_id"]),
            title=str(vid["title"]),
            channel=str(vid["channel"]),
            language=str(vid.get("language") or "en"),
            is_primary=bool(vid.get("is_primary", False)),
            fetched_at=vid["fetched_at"],
        )
        for vid in (videos_resp.data or [])
    ]


@router.put("/admin/recipes/{recipe_id}/video", response_model=RecipeVideoOut)
async def admin_set_primary_video(
    payload: AdminSetVideoRequest,
    recipe_id: str = Path(..., min_length=1, max_length=64),
    _admin: dict[str, str] = Depends(require_admin),
    client: Client = Depends(require_supabase),
) -> RecipeVideoOut:
    """Admin-only endpoint to verify and set a recipe's primary YouTube tutorial."""
    youtube_id = extract_youtube_id(payload.video)
    meta = await verify_youtube_video(youtube_id)

    try:
        recipe_check = (
            client.table("recipes")
            .select("id")
            .eq("id", recipe_id)
            .maybe_single()
            .execute()
        )
        if not recipe_check or not recipe_check.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Recipe not found.",
            )

        client.table("recipe_videos").update({"is_primary": False}).eq(
            "recipe_id", recipe_id
        ).execute()

        now_iso = datetime.now(timezone.utc).isoformat()
        upsert_resp = (
            client.table("recipe_videos")
            .upsert(
                {
                    "recipe_id": recipe_id,
                    "youtube_id": meta["youtube_id"],
                    "title": meta["title"],
                    "channel": meta["channel"],
                    "language": meta["language"],
                    "is_primary": True,
                    "fetched_at": now_iso,
                },
                on_conflict="recipe_id,youtube_id",
            )
            .execute()
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise_database_error(exc)

    row = (upsert_resp.data or [{}])[0]
    return RecipeVideoOut(
        id=str(row.get("id", "")),
        youtube_id=meta["youtube_id"],
        title=meta["title"],
        channel=meta["channel"],
        language=meta["language"],
        is_primary=True,
        fetched_at=row.get("fetched_at") or now_iso,
    )


@router.get("/recipes", response_model=RecipeListResponse)
async def list_recipes(
    response: Response,
    page: int = Query(1, ge=1, le=1000, description="1-based page number"),
    page_size: int = Query(24, ge=1, le=48, description="Items per page (max 48)"),
    category: str | None = Query(None, max_length=60),
    cuisine: str | None = Query(None, max_length=60),
    diet: Literal["veg", "non-veg"] | None = Query(None),
    max_time: int | None = Query(None, ge=1, le=600, description="Max total minutes"),
    difficulty: Literal["easy", "medium", "hard"] | None = Query(None),
    healthy_only: bool = Query(False),
    client: Client = Depends(require_supabase),
) -> RecipeListResponse:
    """List published recipes with pagination and optional metadata filters."""
    set_public_cache_headers(response)

    version_join = (
        "recipe_versions!inner(version_type)"
        if healthy_only
        else "recipe_versions(version_type)"
    )
    select_fields = (
        "id,slug,title,description,cuisine,category,diet_type,difficulty,"
        "prep_minutes,cook_minutes,total_minutes,servings,image_url,"
        f"accent_color,emoji,created_at,{version_join},recipe_tags(tags(name))"
    )

    try:
        query = (
            client.table("recipes")
            .select(select_fields, count="exact")
            .eq("status", "published")
        )

        if category and category.strip():
            query = query.eq("category", category.strip())
        if cuisine and cuisine.strip():
            query = query.eq("cuisine", cuisine.strip())
        if diet is not None:
            query = query.eq("diet_type", diet)
        if difficulty is not None:
            query = query.eq("difficulty", difficulty)
        if max_time is not None:
            query = query.lte("total_minutes", max_time)
        if healthy_only:
            query = query.eq("recipe_versions.version_type", "healthy")

        offset = (page - 1) * page_size
        end = offset + page_size - 1

        result = (
            query.order("title", desc=False)
            .order("id", desc=False)
            .range(offset, end)
            .execute()
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise_database_error(exc)

    rows = result.data or []
    total = int(result.count) if result.count is not None else len(rows)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1

    return RecipeListResponse(
        items=[serialize_recipe_list_item(row) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/categories", response_model=CategoriesResponse)
async def list_categories(
    response: Response,
    client: Client = Depends(require_supabase),
) -> CategoriesResponse:
    """Return all published category and cuisine lists with recipe counts."""
    set_public_cache_headers(response)

    try:
        result = (
            client.table("recipes")
            .select("category,cuisine")
            .eq("status", "published")
            .execute()
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise_database_error(exc)

    rows = result.data or []
    cat_counts: Counter[str] = Counter()
    cuisine_counts: Counter[str] = Counter()

    for row in rows:
        cat = str(row.get("category") or "").strip()
        cui = str(row.get("cuisine") or "").strip()
        if cat:
            cat_counts[cat] += 1
        if cui:
            cuisine_counts[cui] += 1

    categories = [
        CategoryCountItem(name=name, count=count)
        for name, count in sorted(cat_counts.items(), key=lambda pair: (-pair[1], pair[0]))
    ]
    cuisines = [
        CategoryCountItem(name=name, count=count)
        for name, count in sorted(
            cuisine_counts.items(), key=lambda pair: (-pair[1], pair[0])
        )
    ]

    return CategoriesResponse(categories=categories, cuisines=cuisines)


@router.get("/recipes/{slug}", response_model=RecipeDetailOut)
async def get_recipe_detail(
    response: Response,
    slug: str = Path(
        ...,
        min_length=1,
        max_length=100,
        pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
        description="URL slug of a published recipe",
    ),
    client: Client = Depends(require_supabase),
) -> RecipeDetailOut:
    """Fetch a single published recipe with both versions, ingredients, steps, tags, and videos."""
    set_public_cache_headers(response)

    select_fields = (
        "id,slug,title,description,cuisine,category,diet_type,difficulty,"
        "prep_minutes,cook_minutes,total_minutes,servings,image_url,"
        "accent_color,emoji,created_at,"
        "recipe_tags(tags(name)),"
        "recipe_videos(id,youtube_id,title,channel,language,is_primary,fetched_at),"
        "recipe_versions(id,version_type,notes,calories,protein_g,carbs_g,fat_g,fiber_g,"
        "ingredients(id,name,quantity,unit,emoji,sort_order),"
        "steps(id,step_number,title,instruction,timer_seconds))"
    )

    try:
        result = (
            client.table("recipes")
            .select(select_fields)
            .eq("slug", slug)
            .eq("status", "published")
            .maybe_single()
            .execute()
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise_database_error(exc)

    row = result.data if result is not None else None
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found.",
        )

    versions_map: dict[str, RecipeVersionOut] = {}
    for ver in row.get("recipe_versions") or []:
        if not isinstance(ver, dict):
            continue
        ver_type = ver.get("version_type")
        if ver_type not in ("normal", "healthy"):
            continue

        sorted_ings = sorted(
            ver.get("ingredients") or [],
            key=lambda ing: int(ing.get("sort_order", 1)),
        )
        sorted_steps = sorted(
            ver.get("steps") or [],
            key=lambda st: int(st.get("step_number", 1)),
        )

        versions_map[ver_type] = RecipeVersionOut(
            id=str(ver["id"]),
            version_type=ver_type,
            notes=str(ver.get("notes") or ""),
            calories=int(ver["calories"]),
            protein_g=float(ver["protein_g"]),
            carbs_g=float(ver["carbs_g"]),
            fat_g=float(ver["fat_g"]),
            fiber_g=float(ver["fiber_g"]),
            ingredients=[
                IngredientOut(
                    id=str(ing["id"]),
                    name=str(ing["name"]),
                    quantity=None if ing.get("quantity") is None else float(ing["quantity"]),
                    unit=str(ing.get("unit") or ""),
                    emoji=str(ing.get("emoji") or "🥄"),
                    sort_order=int(ing.get("sort_order", 1)),
                )
                for ing in sorted_ings
            ],
            steps=[
                StepOut(
                    id=str(st["id"]),
                    step_number=int(st["step_number"]),
                    title=str(st["title"]),
                    instruction=str(st["instruction"]),
                    timer_seconds=None
                    if st.get("timer_seconds") is None
                    else int(st["timer_seconds"]),
                )
                for st in sorted_steps
            ],
        )

    videos = sorted(
        row.get("recipe_videos") or [],
        key=lambda vid: (not bool(vid.get("is_primary")), str(vid.get("title") or "")),
    )

    prep_min = int(row.get("prep_minutes", 0))
    cook_min = int(row.get("cook_minutes", 0))

    return RecipeDetailOut(
        id=str(row["id"]),
        slug=str(row["slug"]),
        title=str(row["title"]),
        description=str(row["description"]),
        cuisine=str(row["cuisine"]),
        category=str(row["category"]),
        diet_type=row["diet_type"],
        difficulty=row["difficulty"],
        prep_minutes=prep_min,
        cook_minutes=cook_min,
        total_minutes=int(row.get("total_minutes", prep_min + cook_min)),
        servings=int(row["servings"]),
        image_url=str(row.get("image_url") or ""),
        accent_color=str(row.get("accent_color") or "--color-accent"),
        emoji=str(row.get("emoji") or "🍽️"),
        tags=_extract_tags(row),
        versions=versions_map,
        videos=[
            RecipeVideoOut(
                id=str(vid["id"]),
                youtube_id=str(vid["youtube_id"]),
                title=str(vid["title"]),
                channel=str(vid["channel"]),
                language=str(vid.get("language") or "en"),
                is_primary=bool(vid.get("is_primary", False)),
                fetched_at=vid["fetched_at"],
            )
            for vid in videos
        ],
        created_at=row["created_at"],
    )


@router.get("/recipes/{recipe_id}/videos", response_model=list[RecipeVideoOut])
async def get_recipe_videos(
    response: Response,
    recipe_id: str = Path(..., min_length=1, max_length=64),
    client: Client = Depends(require_supabase),
) -> list[RecipeVideoOut]:
    """Return cached YouTube tutorial videos for a published recipe (primary first)."""
    set_public_cache_headers(response)

    try:
        recipe_check = (
            client.table("recipes")
            .select("id")
            .eq("id", recipe_id)
            .eq("status", "published")
            .maybe_single()
            .execute()
        )
        if not recipe_check or not recipe_check.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Recipe not found.",
            )

        videos_resp = (
            client.table("recipe_videos")
            .select("id,youtube_id,title,channel,language,is_primary,fetched_at")
            .eq("recipe_id", recipe_id)
            .order("is_primary", desc=True)
            .execute()
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise_database_error(exc)

    return [
        RecipeVideoOut(
            id=str(vid["id"]),
            youtube_id=str(vid["youtube_id"]),
            title=str(vid["title"]),
            channel=str(vid["channel"]),
            language=str(vid.get("language") or "en"),
            is_primary=bool(vid.get("is_primary", False)),
            fetched_at=vid["fetched_at"],
        )
        for vid in (videos_resp.data or [])
    ]


@router.put("/admin/recipes/{recipe_id}/video", response_model=RecipeVideoOut)
async def admin_set_primary_video(
    payload: AdminSetVideoRequest,
    recipe_id: str = Path(..., min_length=1, max_length=64),
    _admin: dict[str, str] = Depends(require_admin),
    client: Client = Depends(require_supabase),
) -> RecipeVideoOut:
    """Admin-only endpoint to verify and set a recipe's primary YouTube tutorial."""
    youtube_id = extract_youtube_id(payload.video)
    meta = await verify_youtube_video(youtube_id)

    try:
        recipe_check = (
            client.table("recipes")
            .select("id")
            .eq("id", recipe_id)
            .maybe_single()
            .execute()
        )
        if not recipe_check or not recipe_check.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Recipe not found.",
            )

        client.table("recipe_videos").update({"is_primary": False}).eq(
            "recipe_id", recipe_id
        ).execute()

        now_iso = datetime.now(timezone.utc).isoformat()
        upsert_resp = (
            client.table("recipe_videos")
            .upsert(
                {
                    "recipe_id": recipe_id,
                    "youtube_id": meta["youtube_id"],
                    "title": meta["title"],
                    "channel": meta["channel"],
                    "language": meta["language"],
                    "is_primary": True,
                    "fetched_at": now_iso,
                },
                on_conflict="recipe_id,youtube_id",
            )
            .execute()
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise_database_error(exc)

    row = (upsert_resp.data or [{}])[0]
    return RecipeVideoOut(
        id=str(row.get("id", "")),
        youtube_id=meta["youtube_id"],
        title=meta["title"],
        channel=meta["channel"],
        language=meta["language"],
        is_primary=True,
        fetched_at=row.get("fetched_at") or now_iso,
    )
