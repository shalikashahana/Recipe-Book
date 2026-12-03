# Recipe Book Scripts

This folder will hold standalone Python automation and data-pipeline scripts for **Recipe Book** (added in later phases).

Planned scripts (see [docs/REQUIREMENTS.md](../docs/REQUIREMENTS.md)):

- `import_recipes.py` — Bulk import curated recipes from CSV/JSON into Supabase.
- `generate_drafts.py` — Generate structured recipe drafts (normal + healthy versions, nutrition, tags) with Gemini for human review.
- `build_embeddings.py` — Split recipes into semantic chunks and store Gemini embeddings in Supabase `pgvector`.
- `fetch_videos.py` — Fetch, rank, and cache the best YouTube tutorial videos per recipe via YouTube Data API v3.
