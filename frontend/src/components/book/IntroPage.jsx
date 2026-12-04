import React from 'react';
import {
  formatDietLabel,
  formatDifficulty,
  formatDuration,
  getPlaceholderGradientStyle,
  resolveAccentCssVar,
} from '../../lib/recipePresentation';

/**
 * Spread 1 Left Page: Dish photo (or gradient + emoji), title, description, and meta chips.
 */
export function IntroPage({ recipe, hasHealthyVersion = false, onWatchTutorial }) {
  if (!recipe) return null;
  const accentVar = resolveAccentCssVar(recipe.accent_color);

  return (
    <div className="flex flex-col gap-4">
      <div className="aspect-[16/10] w-full overflow-hidden rounded-md border border-line bg-surface">
        {recipe.image_url ? (
          <img
            src={recipe.image_url}
            alt={recipe.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-2"
            style={getPlaceholderGradientStyle(recipe.accent_color)}
          >
            <span className="text-[56px] leading-none select-none" aria-hidden="true">
              {recipe.emoji || '🍽️'}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium">
        <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface px-2.5 py-0.5 text-ink">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: accentVar }}
            aria-hidden="true"
          />
          <span>{recipe.category}</span>
        </span>
        <span className="rounded-pill border border-line bg-surface px-2.5 py-0.5 text-ink">
          {recipe.cuisine}
        </span>
        {hasHealthyVersion && (
          <span className="rounded-pill border border-green/25 bg-green-soft px-2.5 py-0.5 text-green">
            Healthy option
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="m-0 font-display text-[26px] font-medium leading-[1.1] tracking-tight text-ink sm:text-[30px]">
          {recipe.title}
        </h2>
        <p className="m-0 text-[15px] leading-relaxed text-muted">
          {recipe.description}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 rounded-md border border-line bg-surface/70 p-3 text-[13px]">
        <div>
          <span className="block text-[11px] font-medium text-muted">Total time</span>
          <span className="font-medium text-ink">
            {formatDuration(recipe.total_minutes)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] font-medium text-muted">Servings</span>
          <span className="font-medium text-ink">{recipe.servings} servings</span>
        </div>
        <div>
          <span className="block text-[11px] font-medium text-muted">Difficulty</span>
          <span className="font-medium text-ink">
            {formatDifficulty(recipe.difficulty)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] font-medium text-muted">Diet</span>
          <span className="font-medium text-ink">
            {formatDietLabel(recipe.diet_type)}
          </span>
        </div>
      </div>

      {onWatchTutorial && (
        <button
          type="button"
          onClick={onWatchTutorial}
          className="rb-btn rb-btn--secondary h-10 w-full text-[13px]"
        >
          ▶ Watch tutorial
        </button>
      )}
    </div>
  );
}
