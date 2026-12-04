import React from 'react';
import { Link } from 'react-router-dom';
import {
  formatDietLabel,
  formatDifficulty,
  formatDuration,
  getPlaceholderGradientStyle,
  resolveAccentCssVar,
} from '../../lib/recipePresentation';

/**
 * Recipe "book cover" card displayed in the Library grid.
 * Renders cover photo (or tinted accent placeholder + dish emoji), title, time,
 * difficulty, and Healthy version badge, with a gentle CSS 3D tilt on hover.
 */
export function RecipeBookCard({ recipe }) {
  const accentVar = resolveAccentCssVar(recipe.accent_color);
  const isVeg = recipe.diet_type === 'veg';

  return (
    <Link
      to={`/recipes/${recipe.slug}`}
      className="rb-book-card group relative flex h-full flex-col overflow-hidden rounded-lg border border-line bg-card text-ink no-underline focus-visible:outline-2 focus-visible:outline-action focus-visible:outline-offset-2"
    >
      {/* Book spine binding accent strip */}
      <span
        className="absolute inset-y-0 left-0 z-10 w-1.5"
        style={{ backgroundColor: accentVar }}
        aria-hidden="true"
      />

      {/* Cover artwork / photo */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line bg-surface pl-1.5">
        {recipe.image_url ? (
          <img
            src={recipe.image_url}
            alt={recipe.title}
            loading="lazy"
            className="rb-book-card__img h-full w-full object-cover"
          />
        ) : (
          <div
            className="rb-book-card__img flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center"
            style={getPlaceholderGradientStyle(recipe.accent_color)}
          >
            <span className="text-[56px] leading-none select-none" aria-hidden="true">
              {recipe.emoji || '🍽️'}
            </span>
            <span className="rounded-pill border border-line bg-card/85 px-2.5 py-0.5 text-[12px] font-medium text-ink">
              {recipe.cuisine}
            </span>
          </div>
        )}

        {recipe.has_healthy_version && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-pill border border-green/25 bg-green-soft px-2.5 py-1 text-[12px] font-medium text-green">
            <span className="h-1.5 w-1.5 rounded-full bg-green" aria-hidden="true" />
            <span>Healthy version</span>
          </span>
        )}
      </div>

      {/* Book cover metadata */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-5 pl-6">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-[13px] text-muted">
            <span className="truncate">{recipe.category}</span>
            <span className="inline-flex shrink-0 items-center gap-1.5 font-medium">
              <span
                className={`h-2 w-2 rounded-full ${isVeg ? 'bg-green' : 'bg-accent'}`}
                aria-hidden="true"
              />
              <span>{formatDietLabel(recipe.diet_type)}</span>
            </span>
          </div>

          <h2 className="m-0 line-clamp-1 font-display text-[20px] font-medium leading-snug tracking-tight text-ink group-hover:text-accent transition-colors duration-fast">
            {recipe.title}
          </h2>

          <p className="m-0 line-clamp-2 text-[14px] leading-relaxed text-muted">
            {recipe.description}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-line pt-3 text-[13px] font-medium text-muted">
          <span>{formatDuration(recipe.total_minutes)}</span>
          <span>{formatDifficulty(recipe.difficulty)}</span>
        </div>
      </div>
    </Link>
  );
}
