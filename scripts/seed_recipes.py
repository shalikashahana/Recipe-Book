"""
Validate and seed sample recipes from scripts/data/recipes.json into Supabase.

Safe to run repeatedly (idempotent):
  - Upserts recipes by unique `slug`
  - Upserts `normal` and `healthy` rows in `recipe_versions` by `(recipe_id, version_type)`
  - Replaces `ingredients` and `steps` cleanly per version so no duplicates accumulate
  - Upserts `tags` by `name` and syncs `recipe_tags`

Usage (from repository root):
    backend\\venv\\Scripts\\python.exe scripts/seed_recipes.py
    # Optional offline validation only:
    backend\\venv\\Scripts\\python.exe scripts/seed_recipes.py --validate-only
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parents[1]
DATA_FILE = ROOT_DIR / "scripts" / "data" / "recipes.json"
BACKEND_ENV_FILE = ROOT_DIR / "backend" / ".env"

VALID_DIETS = {"veg", "non-veg"}
VALID_DIFFICULTIES = {"easy", "medium", "hard"}
VALID_STATUSES = {"draft", "published"}
VALID_VERSIONS = ("normal", "healthy")


def load_recipes_data(path: Path = DATA_FILE) -> list[dict[str, Any]]:
    """Read and strictly validate the sample recipes JSON payload."""
    if not path.is_file():
        raise FileNotFoundError(f"Recipes dataset not found: {path}")

    with path.open("r", encoding="utf-8") as handle:
        raw = json.load(handle)

    if not isinstance(raw, list) or not raw:
        raise ValueError("recipes.json must contain a non-empty JSON array.")

    seen_slugs: set[str] = set()
    for idx, item in enumerate(raw, start=1):
        if not isinstance(item, dict):
            raise ValueError(f"Recipe #{idx} must be an object.")

        slug = str(item.get("slug", "")).strip()
        title = str(item.get("title", "")).strip()
        if not slug or not title:
            raise ValueError(f"Recipe #{idx} is missing a non-empty slug or title.")
        if slug in seen_slugs:
            raise ValueError(f"Duplicate recipe slug found: {slug}")
        seen_slugs.add(slug)

        diet = item.get("diet_type")
        difficulty = item.get("difficulty")
        status = item.get("status", "published")
        if diet not in VALID_DIETS:
            raise ValueError(f"{slug}: invalid diet_type {diet!r}")
        if difficulty not in VALID_DIFFICULTIES:
            raise ValueError(f"{slug}: invalid difficulty {difficulty!r}")
        if status not in VALID_STATUSES:
            raise ValueError(f"{slug}: invalid status {status!r}")

        if int(item.get("prep_minutes", -1)) < 0 or int(item.get("cook_minutes", -1)) < 0:
            raise ValueError(f"{slug}: prep_minutes and cook_minutes must be >= 0")
        if int(item.get("servings", 0)) <= 0:
            raise ValueError(f"{slug}: servings must be > 0")

        versions = item.get("versions")
        if not isinstance(versions, dict):
            raise ValueError(f"{slug}: missing versions dictionary")

        for version_type in VALID_VERSIONS:
            ver = versions.get(version_type)
            if not isinstance(ver, dict):
                raise ValueError(f"{slug}: missing '{version_type}' version")

            for macro in ("calories", "protein_g", "carbs_g", "fat_g", "fiber_g"):
                if macro not in ver or float(ver[macro]) < 0:
                    raise ValueError(f"{slug} ({version_type}): invalid macro '{macro}'")

            ingredients = ver.get("ingredients")
            steps = ver.get("steps")
            if not isinstance(ingredients, list) or len(ingredients) < 3:
                raise ValueError(f"{slug} ({version_type}): needs at least 3 ingredients")
            if not isinstance(steps, list) or not (5 <= len(steps) <= 9):
                raise ValueError(
                    f"{slug} ({version_type}): expected 5 to 9 steps, found {len(steps) if isinstance(steps, list) else 0}"
                )

            for s_idx, step in enumerate(steps, start=1):
                if not str(step.get("title", "")).strip() or not str(step.get("instruction", "")).strip():
                    raise ValueError(f"{slug} ({version_type}) step {s_idx}: missing title or instruction")
                timer = step.get("timer_seconds")
                if timer is not None and int(timer) < 0:
                    raise ValueError(f"{slug} ({version_type}) step {s_idx}: negative timer_seconds")

    return raw


def load_supabase_credentials() -> tuple[str, str]:
    """Load SUPABASE_URL and SUPABASE_SERVICE_KEY from backend/.env without logging values."""
    try:
        from dotenv import load_dotenv
    except ImportError as exc:
        raise RuntimeError(
            "python-dotenv is missing. Run with backend/venv Python or install backend/requirements.txt."
        ) from exc

    if BACKEND_ENV_FILE.is_file():
        load_dotenv(BACKEND_ENV_FILE, override=False)

    url = os.getenv("SUPABASE_URL", "").strip()
    service_key = os.getenv("SUPABASE_SERVICE_KEY", "").strip()

    if not url or not service_key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_SERVICE_KEY are required in backend/.env before seeding."
        )

    return url, service_key


def seed_all_recipes(recipes: list[dict[str, Any]]) -> dict[str, int]:
    """Upsert validated recipes, versions, ingredients, steps, and tags into Supabase."""
    from supabase import create_client

    url, service_key = load_supabase_credentials()
    client = create_client(url, service_key)

    # Pre-upsert all distinct lowercase tags cleanly in one pass
    unique_tags = sorted(
        {
            str(tag).strip().lower()
            for recipe in recipes
            for tag in recipe.get("tags", [])
            if str(tag).strip()
        }
    )

    tag_id_by_name: dict[str, str] = {}
    if unique_tags:
        tag_rows = [{"name": name} for name in unique_tags]
        tag_resp = (
            client.table("tags")
            .upsert(tag_rows, on_conflict="name")
            .execute()
        )
        for row in tag_resp.data or []:
            tag_id_by_name[row["name"]] = row["id"]

        # Fetch any tags not returned by upsert payload (defensive safety)
        if len(tag_id_by_name) < len(unique_tags):
            fetched_tags = client.table("tags").select("id,name").in_("name", unique_tags).execute()
            for row in fetched_tags.data or []:
                tag_id_by_name[row["name"]] = row["id"]

    counts = {
        "recipes": 0,
        "versions": 0,
        "ingredients": 0,
        "steps": 0,
        "tags": len(tag_id_by_name),
    }

    for item in recipes:
        recipe_payload = {
            "slug": item["slug"].strip(),
            "title": item["title"].strip(),
            "description": item["description"].strip(),
            "cuisine": item["cuisine"].strip(),
            "category": item["category"].strip(),
            "diet_type": item["diet_type"],
            "difficulty": item["difficulty"],
            "prep_minutes": int(item["prep_minutes"]),
            "cook_minutes": int(item["cook_minutes"]),
            "servings": int(item["servings"]),
            "image_url": str(item.get("image_url", "") or "").strip(),
            "accent_color": str(item.get("accent_color", "--color-accent") or "--color-accent").strip(),
            "emoji": str(item.get("emoji", "🍽️") or "🍽️").strip(),
            "status": item.get("status", "published"),
        }

        recipe_resp = (
            client.table("recipes")
            .upsert(recipe_payload, on_conflict="slug")
            .execute()
        )
        recipe_rows = recipe_resp.data or []
        if not recipe_rows:
            recipe_lookup = (
                client.table("recipes")
                .select("id")
                .eq("slug", recipe_payload["slug"])
                .single()
                .execute()
            )
            recipe_id = recipe_lookup.data["id"]
        else:
            recipe_id = recipe_rows[0]["id"]

        counts["recipes"] += 1

        # Sync tags idempotently for this recipe
        client.table("recipe_tags").delete().eq("recipe_id", recipe_id).execute()
        recipe_tag_names = sorted(
            {
                str(t).strip().lower()
                for t in item.get("tags", [])
                if str(t).strip() and str(t).strip().lower() in tag_id_by_name
            }
        )
        if recipe_tag_names:
            client.table("recipe_tags").insert(
                [
                    {"recipe_id": recipe_id, "tag_id": tag_id_by_name[name]}
                    for name in recipe_tag_names
                ]
            ).execute()

        # Upsert normal + healthy versions and replace ingredients + steps
        for version_type in VALID_VERSIONS:
            ver = item["versions"][version_type]
            version_payload = {
                "recipe_id": recipe_id,
                "version_type": version_type,
                "notes": str(ver.get("notes", "") or "").strip(),
                "calories": int(ver["calories"]),
                "protein_g": round(float(ver["protein_g"]), 1),
                "carbs_g": round(float(ver["carbs_g"]), 1),
                "fat_g": round(float(ver["fat_g"]), 1),
                "fiber_g": round(float(ver["fiber_g"]), 1),
            }

            ver_resp = (
                client.table("recipe_versions")
                .upsert(version_payload, on_conflict="recipe_id,version_type")
                .execute()
            )
            ver_rows = ver_resp.data or []
            if not ver_rows:
                ver_lookup = (
                    client.table("recipe_versions")
                    .select("id")
                    .eq("recipe_id", recipe_id)
                    .eq("version_type", version_type)
                    .single()
                    .execute()
                )
                version_id = ver_lookup.data["id"]
            else:
                version_id = ver_rows[0]["id"]

            counts["versions"] += 1

            # Replace ordered ingredients cleanly so re-running never creates duplicates
            client.table("ingredients").delete().eq("version_id", version_id).execute()
            ing_rows = []
            for sort_idx, ing in enumerate(ver["ingredients"], start=1):
                raw_qty = ing.get("quantity")
                qty = None if raw_qty is None else round(float(raw_qty), 2)
                ing_rows.append(
                    {
                        "version_id": version_id,
                        "name": str(ing["name"]).strip(),
                        "quantity": qty,
                        "unit": str(ing.get("unit", "") or "").strip(),
                        "emoji": str(ing.get("emoji", "🥄") or "🥄").strip(),
                        "sort_order": sort_idx,
                    }
                )
            if ing_rows:
                client.table("ingredients").insert(ing_rows).execute()
                counts["ingredients"] += len(ing_rows)

            # Replace ordered steps cleanly
            client.table("steps").delete().eq("version_id", version_id).execute()
            step_rows = []
            for step_num, step in enumerate(ver["steps"], start=1):
                raw_timer = step.get("timer_seconds")
                step_rows.append(
                    {
                        "version_id": version_id,
                        "step_number": step_num,
                        "title": str(step["title"]).strip(),
                        "instruction": str(step["instruction"]).strip(),
                        "timer_seconds": None if raw_timer is None else int(raw_timer),
                    }
                )
            if step_rows:
                client.table("steps").insert(step_rows).execute()
                counts["steps"] += len(step_rows)

    return counts


def main() -> int:
    parser = argparse.ArgumentParser(description="Seed Recipe Book recipes into Supabase.")
    parser.add_argument(
        "--validate-only",
        action="store_true",
        help="Validate scripts/data/recipes.json without connecting to Supabase.",
    )
    args = parser.parse_args()

    try:
        recipes = load_recipes_data()
    except Exception as exc:
        print(f"Validation error: {exc}", file=sys.stderr)
        return 1

    print(f"Validated {len(recipes)} recipes in {DATA_FILE.relative_to(ROOT_DIR)}.")
    if args.validate_only:
        return 0

    try:
        summary = seed_all_recipes(recipes)
    except Exception as exc:
        print(f"Seed failed: {exc}", file=sys.stderr)
        return 1

    print(
        f"Seeded {summary['recipes']} recipes, "
        f"{summary['versions']} versions, "
        f"{summary['ingredients']} ingredients, "
        f"{summary['steps']} steps, and "
        f"{summary['tags']} tags."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
