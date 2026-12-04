import React from 'react';
import {
  formatDuration,
  getPlaceholderGradientStyle,
  resolveAccentCssVar,
} from '../../lib/recipePresentation';

/**
 * Closed 3D Recipe Book Cover.
 * Displays the dish accent color, cover photo (or gradient + emoji),
 * "Recipe Book" mark, gold-lined spine, right-edge page stack, and "Open the book" hint.
 */
export function BookCover({ recipe, onOpen, isOpening = false }) {
  const accentVar = resolveAccentCssVar(recipe?.accent_color);

  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={isOpening}
      aria-label={`Open recipe book for ${recipe?.title || 'recipe'}`}
      className="group relative mx-auto block w-full max-w-[360px] cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-action focus-visible:outline-offset-4 sm:max-w-[400px]"
    >
      {/* Soft ground shadow */}
      <div
        className="pointer-events-none absolute -bottom-5 inset-x-4 h-8 rounded-full blur-xl transition-opacity duration-slow"
        style={{
          backgroundColor: 'color-mix(in oklab, var(--color-ink) 28%, transparent)',
          opacity: isOpening ? 0.18 : 0.36,
        }}
        aria-hidden="true"
      />

      {/* Book volume + right-side page stack */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-r-lg rounded-l-[4px] border border-line-strong bg-card shadow-hover">
        {/* Stacked paper edges on the right */}
        <div
          className="pointer-events-none absolute inset-y-2 right-0 w-3 border-l border-line bg-surface"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, var(--color-card) 0px, var(--color-card) 1px, var(--color-surface) 1px, var(--color-surface) 3px)',
          }}
          aria-hidden="true"
        />

        {/* Cover surface */}
        <div
          className="relative flex h-full flex-col justify-between overflow-hidden pr-3"
          style={{
            background: `linear-gradient(155deg, color-mix(in oklab, ${accentVar} 92%, var(--color-ink)) 0%, color-mix(in oklab, ${accentVar} 74%, var(--color-ink)) 100%)`,
          }}
        >
          {/* Left spine with subtle gold line */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-7 border-r"
            style={{
              background:
                'linear-gradient(90deg, color-mix(in oklab, var(--color-ink) 32%, transparent) 0%, color-mix(in oklab, var(--color-ink) 8%, transparent) 70%, transparent 100%)',
              borderColor: 'color-mix(in oklab, var(--color-yellow) 55%, transparent)',
            }}
            aria-hidden="true"
          >
            <div
              className="absolute inset-y-4 right-1.5 w-px"
              style={{ backgroundColor: 'var(--color-yellow)' }}
            />
          </div>

          {/* Subtle paper/cloth noise */}
          <div className="rb-paper-noise pointer-events-none absolute inset-0" aria-hidden="true" />

          {/* Top mark */}
          <div className="relative z-10 flex items-center justify-between pl-10 pr-5 pt-6 text-accent-ink/90">
            <span className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-widest">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--color-yellow)' }}
                aria-hidden="true"
              />
              Recipe Book
            </span>
            <span className="text-[12px] font-medium text-accent-ink/80">
              {formatDuration(recipe?.total_minutes)}
            </span>
          </div>

          {/* Center framed dish image or emoji placeholder */}
          <div className="relative z-10 mx-auto my-auto w-[74%] pl-4">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-md border border-card/30 bg-card shadow-hover transition-transform duration-fast ease-ui group-hover:scale-[1.02]">
              {recipe?.image_url ? (
                <img
                  src={recipe.image_url}
                  alt={recipe.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full flex-col items-center justify-center gap-1.5"
                  style={getPlaceholderGradientStyle(recipe?.accent_color)}
                >
                  <span className="text-[56px] leading-none select-none" aria-hidden="true">
                    {recipe?.emoji || '🍽️'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom title & Open hint */}
          <div className="relative z-10 flex flex-col gap-3 pb-6 pl-10 pr-5 text-accent-ink">
            <div>
              <span className="text-[12px] font-medium text-accent-ink/80">
                {recipe?.cuisine} · {recipe?.category}
              </span>
              <h1 className="m-0 mt-1 font-display text-[28px] font-medium leading-[1.08] tracking-tight text-accent-ink sm:text-[32px]">
                {recipe?.title}
              </h1>
            </div>

            <div className="flex items-center justify-between border-t border-accent-ink/20 pt-3 text-[13px] font-medium text-accent-ink/95">
              <span>Open the book</span>
              <span className="transition-transform duration-fast ease-ui group-hover:translate-x-1" aria-hidden="true">
                →
              </span>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
