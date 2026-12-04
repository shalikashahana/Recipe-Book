"""Pydantic response schemas for recipe browsing, detail views, and search."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class IngredientOut(BaseModel):
    """Single scaled ingredient entry inside a recipe version."""

    id: str
    name: str
    quantity: float | None = None
    unit: str = ""
    emoji: str = "🥄"
    sort_order: int = 1


class StepOut(BaseModel):
    """Single numbered cooking instruction inside a recipe version."""

    id: str
    step_number: int
    title: str
    instruction: str
    timer_seconds: int | None = None


class RecipeVersionOut(BaseModel):
    """Normal or healthy variant of a recipe with nutrition estimates and method."""

    id: str
    version_type: Literal["normal", "healthy"]
    notes: str = ""
    calories: int
    protein_g: float
    carbs_g: float
    fat_g: float
    fiber_g: float
    ingredients: list[IngredientOut] = Field(default_factory=list)
    steps: list[StepOut] = Field(default_factory=list)


class RecipeVideoOut(BaseModel):
    """Cached YouTube tutorial metadata (empty until Step 5)."""

    id: str
    youtube_id: str
    title: str
    channel: str
    language: str = "en"
    is_primary: bool = False
    fetched_at: datetime


class RecipeListItem(BaseModel):
    """Compact recipe card item returned by /recipes and /search."""

    id: str
    slug: str
    title: str
    description: str
    cuisine: str
    category: str
    diet_type: Literal["veg", "non-veg"]
    difficulty: Literal["easy", "medium", "hard"]
    prep_minutes: int
    cook_minutes: int
    total_minutes: int
    servings: int
    image_url: str = ""
    accent_color: str = "--color-accent"
    emoji: str = "🍽️"
    has_healthy_version: bool = False
    tags: list[str] = Field(default_factory=list)
    created_at: datetime


class RecipeListResponse(BaseModel):
    """Paginated recipe list response."""

    items: list[RecipeListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class RecipeDetailOut(BaseModel):
    """Full recipe payload with both normal and healthy versions, tags, and videos."""

    id: str
    slug: str
    title: str
    description: str
    cuisine: str
    category: str
    diet_type: Literal["veg", "non-veg"]
    difficulty: Literal["easy", "medium", "hard"]
    prep_minutes: int
    cook_minutes: int
    total_minutes: int
    servings: int
    image_url: str = ""
    accent_color: str = "--color-accent"
    emoji: str = "🍽️"
    tags: list[str] = Field(default_factory=list)
    versions: dict[str, RecipeVersionOut] = Field(default_factory=dict)
    videos: list[RecipeVideoOut] = Field(default_factory=list)
    created_at: datetime


class CategoryCountItem(BaseModel):
    """Category or cuisine label paired with its published recipe count."""

    name: str
    count: int


class CategoriesResponse(BaseModel):
    """Published category and cuisine counts for Library filter controls."""

    categories: list[CategoryCountItem]
    cuisines: list[CategoryCountItem]


class SearchSuggestionItem(BaseModel):
    """Lightweight typeahead suggestion item for the Navbar search dropdown."""

    slug: str
    title: str
    image_url: str = ""
    accent_color: str = "--color-accent"
    emoji: str = "🍽️"
    category: str
    cuisine: str


class SuggestResponse(BaseModel):
    """Typeahead response containing up to 6 suggestions."""

    query: str
    suggestions: list[SearchSuggestionItem]


class SearchResponse(BaseModel):
    """Full search result response ordered by trigram relevance."""

    query: str
    items: list[RecipeListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminSetVideoRequest(BaseModel):
    """Request payload for admin primary video override."""

    video: str = Field(..., min_length=11, max_length=250)
