import React from 'react';

/**
 * Last Spread Left Page: Per-serving nutrition summary + SVG macro donut chart
 * + required estimate disclaimer.
 */
export function NutritionPage({ versionData, activeVersion = 'normal' }) {
  if (!versionData) return null;

  const proteinKcal = Number(versionData.protein_g || 0) * 4;
  const carbsKcal = Number(versionData.carbs_g || 0) * 4;
  const fatKcal = Number(versionData.fat_g || 0) * 9;
  const totalMacroKcal = Math.max(1, proteinKcal + carbsKcal + fatKcal);

  const proteinPct = Math.round((proteinKcal / totalMacroKcal) * 100);
  const carbsPct = Math.round((carbsKcal / totalMacroKcal) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);

  // SVG donut geometry (radius = 38, circumference ~= 238.76)
  const r = 38;
  const c = 2 * Math.PI * r;
  const proteinLen = (proteinPct / 100) * c;
  const carbsLen = (carbsPct / 100) * c;
  const fatLen = (fatPct / 100) * c;

  return (
    <div className="flex flex-col gap-4">
      <div className="border-b border-line pb-3">
        <h2 className="m-0 font-display text-[22px] font-medium text-ink">
          Nutrition per serving
        </h2>
        <p className="m-0 text-[13px] text-muted">
          {activeVersion === 'healthy' ? 'Healthy version' : 'Classic version'}
        </p>
      </div>

      {/* SVG Donut + Calories */}
      <div className="flex items-center gap-5 rounded-md border border-line bg-surface/65 p-4">
        <div className="relative h-24 w-24 shrink-0">
          <svg
            viewBox="0 0 100 100"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`Macro breakdown: ${proteinPct}% protein, ${carbsPct}% carbs, ${fatPct}% fat`}
          >
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="var(--color-surface)"
              strokeWidth="12"
            />
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="var(--color-green)"
              strokeWidth="12"
              strokeDasharray={`${proteinLen} ${c}`}
              strokeDashoffset="0"
            />
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="var(--color-yellow)"
              strokeWidth="12"
              strokeDasharray={`${carbsLen} ${c}`}
              strokeDashoffset={-proteinLen}
            />
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="12"
              strokeDasharray={`${fatLen} ${c}`}
              strokeDashoffset={-(proteinLen + carbsLen)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-[19px] font-medium leading-none tabular-nums text-ink">
              {versionData.calories}
            </span>
            <span className="text-[11px] text-muted">kcal</span>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2 text-[14px]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-ink">
              <span className="h-2.5 w-2.5 rounded-full bg-green" aria-hidden="true" />
              Protein
            </span>
            <span className="font-medium tabular-nums text-ink">
              {versionData.protein_g} g
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-ink">
              <span className="h-2.5 w-2.5 rounded-full bg-yellow" aria-hidden="true" />
              Carbs
            </span>
            <span className="font-medium tabular-nums text-ink">
              {versionData.carbs_g} g
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-ink">
              <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
              Fat
            </span>
            <span className="font-medium tabular-nums text-ink">
              {versionData.fat_g} g
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-line pt-1.5">
            <span className="text-muted">Fiber</span>
            <span className="font-medium tabular-nums text-ink">
              {versionData.fiber_g} g
            </span>
          </div>
        </div>
      </div>

      <p className="m-0 text-[12px] text-muted">
        Values are estimates and not medical advice.
      </p>
    </div>
  );
}
