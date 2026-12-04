import React from 'react';
import { formatScaledQuantity } from '../../lib/recipePresentation';
import { Card } from '../ui/Card';

/**
 * Ingredients list with an interactive servings adjuster that scales quantities proportionally.
 */
export function IngredientsPanel({
  ingredients = [],
  baseServings = 2,
  servings = 2,
  onServingsChange,
}) {
  const canDecrease = servings > 1;
  const canIncrease = servings < 24;
  const isAdjusted = servings !== baseServings;

  return (
    <Card className="flex flex-col gap-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="m-0 font-display text-[24px] font-medium text-ink">
            Ingredients
          </h2>
          <p className="m-0 mt-0.5 text-[14px] text-muted">
            Scaled cleanly for {servings} {servings === 1 ? 'serving' : 'servings'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdjusted && (
            <button
              type="button"
              onClick={() => onServingsChange(baseServings)}
              className="mr-1 cursor-pointer text-[13px] font-medium text-accent hover:underline"
            >
              Reset ({baseServings})
            </button>
          )}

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
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[6px] text-[18px] font-medium text-ink transition-colors duration-fast hover:bg-card disabled:cursor-not-allowed disabled:opacity-40"
            >
              −
            </button>
            <span
              className="min-w-[3.25rem] text-center text-[15px] font-medium tabular-nums text-ink"
              aria-live="polite"
            >
              {servings}
            </span>
            <button
              type="button"
              disabled={!canIncrease}
              onClick={() => onServingsChange(Math.min(24, servings + 1))}
              aria-label="Increase servings"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[6px] text-[18px] font-medium text-ink transition-colors duration-fast hover:bg-card disabled:cursor-not-allowed disabled:opacity-40"
            >
              +
            </button>
          </div>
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
              className="flex items-center justify-between gap-4 py-3 text-[16px] leading-snug"
            >
              <span className="flex items-center gap-3 text-ink">
                <span className="text-[20px] leading-none select-none" aria-hidden="true">
                  {item.emoji || '🥄'}
                </span>
                <span>{item.name}</span>
              </span>

              {measureLabel && (
                <span className="shrink-0 text-right font-medium tabular-nums text-ink">
                  {measureLabel}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
