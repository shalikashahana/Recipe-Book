import React from 'react';
import { formatScaledQuantity } from '../../lib/recipePresentation';

/**
 * Spread 1 Right Page: Ingredients list with emoji per item, scaled quantities,
 * and an inline servings (- / +) adjuster.
 */
export function IngredientsPage({
  ingredients = [],
  baseServings = 2,
  servings = 2,
  onServingsChange,
  isContinuation = false,
}) {
  const canDecrease = servings > 1;
  const canIncrease = servings < 24;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <h2 className="m-0 font-display text-[22px] font-medium text-ink">
            {isContinuation ? 'Ingredients (cont.)' : 'Ingredients'}
          </h2>
          <p className="m-0 text-[13px] text-muted">
            For {servings} {servings === 1 ? 'serving' : 'servings'}
          </p>
        </div>

        <div
          className="inline-flex items-center rounded-sm border border-line-strong bg-surface p-0.5"
          role="group"
          aria-label="Adjust servings"
        >
          <button
            type="button"
            disabled={!canDecrease}
            onClick={() => onServingsChange(Math.max(1, servings - 1))}
            aria-label="Decrease servings"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] text-[16px] font-medium text-ink transition-colors duration-fast hover:bg-card disabled:cursor-not-allowed disabled:opacity-40"
          >
            −
          </button>
          <span
            className="min-w-[2.5rem] text-center text-[14px] font-medium tabular-nums text-ink"
            aria-live="polite"
          >
            {servings}
          </span>
          <button
            type="button"
            disabled={!canIncrease}
            onClick={() => onServingsChange(Math.min(24, servings + 1))}
            aria-label="Increase servings"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] text-[16px] font-medium text-ink transition-colors duration-fast hover:bg-card disabled:cursor-not-allowed disabled:opacity-40"
          >
            +
          </button>
        </div>
      </div>

      <ul className="m-0 flex list-none flex-col divide-y divide-line p-0">
        {ingredients.map((item) => {
          const qtyText = formatScaledQuantity(
            item.quantity,
            baseServings,
            servings
          );
          const unitText = item.unit ? ` ${item.unit}` : '';
          const measureLabel = qtyText ? `${qtyText}${unitText}` : unitText.trim();

          return (
            <li
              key={item.id || `${item.sort_order}-${item.name}`}
              className="flex items-center justify-between gap-3 py-2 text-[14px] leading-snug"
            >
              <span className="flex items-center gap-2.5 text-ink">
                <span className="text-[18px] leading-none select-none" aria-hidden="true">
                  {item.emoji || '🥄'}
                </span>
                <span>{item.name}</span>
              </span>
              {measureLabel && (
                <span className="shrink-0 font-medium tabular-nums text-ink">
                  {measureLabel}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
