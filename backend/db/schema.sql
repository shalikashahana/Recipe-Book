-- ============================================================================
-- Recipe Book Database Schema (Supabase / PostgreSQL)
--
-- HOW TO RUN:
--   1. Open your Supabase Dashboard -> SQL Editor.
--   2. Paste the full contents of this file.
--   3. Click "Run".
--
-- SECURITY MODEL (RLS + Backend-Only Access):
--   Row Level Security (RLS) is enabled on EVERY table in this file, and ZERO
--   public policies are created for `anon` or `authenticated` roles.
--   The React browser client NEVER connects to or queries Supabase directly.
--   Only the Python FastAPI backend (using SUPABASE_SERVICE_KEY / service_role)
--   reads and writes to these tables safely on the server side.
-- ============================================================================

-- Extensions required for UUID generation and fuzzy trigram search
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

-- ----------------------------------------------------------------------------
-- 1. Core Recipes Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    cuisine TEXT NOT NULL,
    category TEXT NOT NULL,
    diet_type TEXT NOT NULL CHECK (diet_type IN ('veg', 'non-veg')),
    difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    prep_minutes INTEGER NOT NULL CHECK (prep_minutes >= 0),
    cook_minutes INTEGER NOT NULL CHECK (cook_minutes >= 0),
    total_minutes INTEGER GENERATED ALWAYS AS (prep_minutes + cook_minutes) STORED,
    servings INTEGER NOT NULL CHECK (servings > 0),
    image_url TEXT NOT NULL DEFAULT '',
    accent_color TEXT NOT NULL DEFAULT '--color-accent',
    emoji TEXT NOT NULL DEFAULT '🍽️',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. Recipe Versions (Normal & Healthy)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recipe_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
    version_type TEXT NOT NULL CHECK (version_type IN ('normal', 'healthy')),
    notes TEXT NOT NULL DEFAULT '',
    calories INTEGER NOT NULL CHECK (calories >= 0),
    protein_g NUMERIC(6, 1) NOT NULL CHECK (protein_g >= 0),
    carbs_g NUMERIC(6, 1) NOT NULL CHECK (carbs_g >= 0),
    fat_g NUMERIC(6, 1) NOT NULL CHECK (fat_g >= 0),
    fiber_g NUMERIC(6, 1) NOT NULL CHECK (fiber_g >= 0),
    UNIQUE (recipe_id, version_type)
);

-- ----------------------------------------------------------------------------
-- 3. Ingredients (Per Version)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ingredients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version_id UUID NOT NULL REFERENCES public.recipe_versions(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    quantity NUMERIC(8, 2) CHECK (quantity IS NULL OR quantity >= 0),
    unit TEXT NOT NULL DEFAULT '',
    emoji TEXT NOT NULL DEFAULT '🥄',
    sort_order INTEGER NOT NULL DEFAULT 1
);

-- ----------------------------------------------------------------------------
-- 4. Cooking Steps (Per Version)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version_id UUID NOT NULL REFERENCES public.recipe_versions(id) ON DELETE CASCADE,
    step_number INTEGER NOT NULL CHECK (step_number > 0),
    title TEXT NOT NULL,
    instruction TEXT NOT NULL,
    timer_seconds INTEGER CHECK (timer_seconds IS NULL OR timer_seconds >= 0),
    UNIQUE (version_id, step_number)
);

-- ----------------------------------------------------------------------------
-- 5. Tags & Recipe-Tag Join Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS public.recipe_tags (
    recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
    PRIMARY KEY (recipe_id, tag_id)
);

-- ----------------------------------------------------------------------------
-- 6. Cached YouTube Tutorial Videos (Left empty in Step 3; populated in Step 5)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recipe_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
    youtube_id TEXT NOT NULL,
    title TEXT NOT NULL,
    channel TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Indexes (Lookups, Filtering, Foreign Keys & Fuzzy Trigram Search)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_recipes_slug ON public.recipes (slug);
CREATE INDEX IF NOT EXISTS idx_recipes_category ON public.recipes (category);
CREATE INDEX IF NOT EXISTS idx_recipes_cuisine ON public.recipes (cuisine);
CREATE INDEX IF NOT EXISTS idx_recipes_status ON public.recipes (status);
CREATE INDEX IF NOT EXISTS idx_recipes_total_minutes ON public.recipes (total_minutes);

-- Trigram GIN indexes for typo-tolerant search (e.g. "biriyani" -> "Chicken Biryani")
CREATE INDEX IF NOT EXISTS idx_recipes_title_trgm
    ON public.recipes USING gin (title extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_recipes_cuisine_trgm
    ON public.recipes USING gin (cuisine extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_ingredients_name_trgm
    ON public.ingredients USING gin (name extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tags_name_trgm
    ON public.tags USING gin (name extensions.gin_trgm_ops);

-- Join/foreign-key indexes
CREATE INDEX IF NOT EXISTS idx_recipe_versions_recipe_id ON public.recipe_versions (recipe_id);
CREATE INDEX IF NOT EXISTS idx_ingredients_version_id ON public.ingredients (version_id);
CREATE INDEX IF NOT EXISTS idx_steps_version_id ON public.steps (version_id);
CREATE INDEX IF NOT EXISTS idx_recipe_tags_tag_id ON public.recipe_tags (tag_id);
CREATE INDEX IF NOT EXISTS idx_recipe_videos_recipe_id ON public.recipe_videos (recipe_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_recipe_videos_recipe_youtube_unique
    ON public.recipe_videos (recipe_id, youtube_id);

-- ----------------------------------------------------------------------------
-- Row Level Security (Enabled Everywhere — Zero Public Policies)
-- ----------------------------------------------------------------------------
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_videos ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Fuzzy Search RPC Function: search_recipes(q text)
-- Ranks published recipes using pg_trgm similarity across title, cuisine,
-- category, tags, and ingredients so misspellings like "biriyani" still match.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.search_recipes(q TEXT)
RETURNS TABLE (
    id UUID,
    slug TEXT,
    title TEXT,
    description TEXT,
    cuisine TEXT,
    category TEXT,
    diet_type TEXT,
    difficulty TEXT,
    prep_minutes INTEGER,
    cook_minutes INTEGER,
    total_minutes INTEGER,
    servings INTEGER,
    image_url TEXT,
    accent_color TEXT,
    emoji TEXT,
    created_at TIMESTAMPTZ,
    has_healthy_version BOOLEAN,
    tags TEXT[],
    score DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
    WITH params AS (
        SELECT
            trim(lower(coalesce(q, ''))) AS q_norm,
            '%' || replace(
                replace(
                    replace(trim(lower(coalesce(q, ''))), '\', '\\'),
                    '%',
                    '\%'
                ),
                '_',
                '\_'
            ) || '%' AS q_like,
            regexp_split_to_array(trim(lower(coalesce(q, ''))), '\s+') AS q_tokens
    ),
    scored AS (
        SELECT
            r.id,
            r.slug,
            r.title,
            r.description,
            r.cuisine,
            r.category,
            r.diet_type,
            r.difficulty,
            r.prep_minutes,
            r.cook_minutes,
            r.total_minutes,
            r.servings,
            r.image_url,
            r.accent_color,
            r.emoji,
            r.created_at,
            EXISTS (
                SELECT 1
                FROM public.recipe_versions rv
                WHERE rv.recipe_id = r.id AND rv.version_type = 'healthy'
            ) AS has_healthy_version,
            COALESCE(
                ARRAY(
                    SELECT DISTINCT t.name
                    FROM public.recipe_tags rt
                    JOIN public.tags t ON t.id = rt.tag_id
                    WHERE rt.recipe_id = r.id
                    ORDER BY t.name
                ),
                ARRAY[]::TEXT[]
            ) AS tags,
            (
                -- Exact / substring title boost
                CASE
                    WHEN lower(r.title) = p.q_norm THEN 4.0
                    WHEN lower(r.title) LIKE p.q_like ESCAPE '\' THEN 2.6
                    ELSE 0.0
                END
                -- Fuzzy trigram similarity on title (handles misspellings like "biriyani")
                + GREATEST(
                    extensions.word_similarity(p.q_norm, lower(r.title)),
                    extensions.similarity(p.q_norm, lower(r.title))
                ) * 3.0
                -- Cuisine & category match
                + GREATEST(
                    extensions.word_similarity(p.q_norm, lower(r.cuisine)),
                    extensions.similarity(p.q_norm, lower(r.cuisine)),
                    CASE WHEN lower(r.cuisine) LIKE p.q_like ESCAPE '\' THEN 0.9 ELSE 0.0 END
                ) * 1.6
                + GREATEST(
                    extensions.word_similarity(p.q_norm, lower(r.category)),
                    CASE WHEN lower(r.category) LIKE p.q_like ESCAPE '\' THEN 0.8 ELSE 0.0 END
                ) * 1.2
                -- Tag match
                + COALESCE((
                    SELECT MAX(
                        GREATEST(
                            extensions.word_similarity(p.q_norm, lower(t.name)),
                            extensions.similarity(p.q_norm, lower(t.name)),
                            CASE WHEN lower(t.name) LIKE p.q_like ESCAPE '\' THEN 0.95 ELSE 0.0 END
                        )
                    )
                    FROM public.recipe_tags rt
                    JOIN public.tags t ON t.id = rt.tag_id
                    WHERE rt.recipe_id = r.id
                ), 0.0) * 1.8
                -- Ingredient match across recipe versions
                + COALESCE((
                    SELECT MAX(
                        GREATEST(
                            extensions.word_similarity(p.q_norm, lower(ing.name)),
                            extensions.similarity(p.q_norm, lower(ing.name)),
                            CASE WHEN lower(ing.name) LIKE p.q_like ESCAPE '\' THEN 0.9 ELSE 0.0 END
                        )
                    )
                    FROM public.recipe_versions rv
                    JOIN public.ingredients ing ON ing.version_id = rv.id
                    WHERE rv.recipe_id = r.id
                ), 0.0) * 1.5
                -- Token bonus for multi-word queries (e.g. "south indian", "high protein", "egg rice")
                + COALESCE((
                    SELECT SUM(
                        CASE WHEN length(tok) >= 2 AND (
                            position(tok IN lower(r.title)) > 0
                            OR position(tok IN lower(r.cuisine)) > 0
                            OR position(tok IN lower(r.category)) > 0
                            OR EXISTS (
                                SELECT 1
                                FROM public.recipe_tags rt2
                                JOIN public.tags t2 ON t2.id = rt2.tag_id
                                WHERE rt2.recipe_id = r.id AND position(tok IN lower(t2.name)) > 0
                            )
                            OR EXISTS (
                                SELECT 1
                                FROM public.recipe_versions rv2
                                JOIN public.ingredients ing2 ON ing2.version_id = rv2.id
                                WHERE rv2.recipe_id = r.id AND position(tok IN lower(ing2.name)) > 0
                            )
                        ) THEN 0.45 ELSE 0.0 END
                    )
                    FROM unnest(p.q_tokens) AS tok
                ), 0.0)
            )::DOUBLE PRECISION AS score,
            -- Binary relevance gate so weak noisy trigrams are filtered out cleanly
            (
                lower(r.title) LIKE p.q_like ESCAPE '\'
                OR lower(r.cuisine) LIKE p.q_like ESCAPE '\'
                OR lower(r.category) LIKE p.q_like ESCAPE '\'
                OR lower(r.description) LIKE p.q_like ESCAPE '\'
                OR GREATEST(
                    extensions.word_similarity(p.q_norm, lower(r.title)),
                    extensions.similarity(p.q_norm, lower(r.title)),
                    extensions.word_similarity(p.q_norm, lower(r.cuisine)),
                    extensions.word_similarity(p.q_norm, lower(r.category))
                ) >= 0.30
                OR EXISTS (
                    SELECT 1
                    FROM public.recipe_tags rt
                    JOIN public.tags t ON t.id = rt.tag_id
                    WHERE rt.recipe_id = r.id
                      AND (
                          lower(t.name) LIKE p.q_like ESCAPE '\'
                          OR extensions.word_similarity(p.q_norm, lower(t.name)) >= 0.35
                      )
                )
                OR EXISTS (
                    SELECT 1
                    FROM public.recipe_versions rv
                    JOIN public.ingredients ing ON ing.version_id = rv.id
                    WHERE rv.recipe_id = r.id
                      AND (
                          lower(ing.name) LIKE p.q_like ESCAPE '\'
                          OR extensions.word_similarity(p.q_norm, lower(ing.name)) >= 0.35
                      )
                )
            ) AS is_relevant
        FROM public.recipes r
        CROSS JOIN params p
        WHERE r.status = 'published'
          AND length(p.q_norm) >= 2
    )
    SELECT
        id,
        slug,
        title,
        description,
        cuisine,
        category,
        diet_type,
        difficulty,
        prep_minutes,
        cook_minutes,
        total_minutes,
        servings,
        image_url,
        accent_color,
        emoji,
        created_at,
        has_healthy_version,
        tags,
        score
    FROM scored
    WHERE is_relevant
    ORDER BY score DESC, title ASC;
$$;

-- Restrict search_recipes execution strictly to backend service_role
REVOKE ALL ON FUNCTION public.search_recipes(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_recipes(TEXT) TO service_role;
