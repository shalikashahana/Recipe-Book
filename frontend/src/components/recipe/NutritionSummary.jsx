import React from 'react';
import { Card } from '../ui/Card';

/**
 * Compute proportional energy percentages across protein, carbs, and fat for clean macro bars.
 */
function computeMacroShare(version) {
  if (!version) return { proteinPct: 0, carbsPct: 0, fatPct: 0 };
  const proteinKcal = Number(version.protein_g || 0) * 4;
  const carbsKcal = Number(version.carbs_g || 0) * 4;
  const fatKcal = Number(version.fat_g || 0) * 9;
  const totalKcal = proteinKcal + carbsKcal + fatKcal;
  if (totalKcal <= 0) return { proteinPct: 0, carbsPct: 0, fatPct: 0 };

  return {
    proteinPct: Math.round((proteinKcal / totalKcal) * 100),
    carbsPct: Math.round((carbsKcal / totalKcal) * 100),
    fatPct: Math.round((fatKcal / totalKcal) * 100),
  };
}

/**
 * Per-serving nutrition summary with visual macro bars, Normal vs Healthy delta,
 * and the required non-medical estimate notice.
 */
export function NutritionSummary({
  activeVersion,
  normalVersion,
  healthyVersion,
}) {
  const versionData =
    activeVersion === 'healthy' ? healthyVersion : normalVersion;

  if (!versionData) return null;

  const shares = computeMacroShare(versionData);
  const calorieDiff =
    normalVersion && healthyVersion
      ? Number(normalVersion.calories) - Number(healthyVersion.calories)
      : 0;
  const fatDiff =
    normalVersion && healthyVersion
      ? Number((Number(normalVersion.fat_g) - Number(healthyVersion.fat_g)).toFixed(1))
      : 0;

  const macroRows = [
    {
      label: 'Protein',
      value: `${versionData.protein_g} g`,
      pct: shares.proteinPct,
      barClass: 'bg-green',
    },
    {
      label: 'Carbs',
      value: `${versionData.carbs_g} g`,
      pct: shares.carbsPct,
      barClass: 'bg-yellow',
    },
    {
      label: 'Fat',
      value: `${versionData.fat_g} g`,
      pct: shares.fatPct,
      barClass: 'bg-accent',
    },
  ];

  return (
    <Card className="flex flex-col gap-5 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
        <div>
          <h2 className="m-0 font-display text-[24px] font-medium text-ink">
            Nutrition per serving
          </h2>
          <p className="m-0 mt-0.5 text-[14px] text-muted">
            {activeVersion === 'healthy' ? 'Healthy version profile' : 'Classic version profile'}
          </p>
        </div>

        <div className="text-right">
          <span className="font-display text-[32px] font-medium leading-none tabular-nums text-ink">
            {versionData.calories}
          </span>
          <span className="ml-1.5 text-[14px] font-medium text-muted">kcal</span>
        </div>
      </div>

      {/* Macro energy distribution bars */}
      <div className="flex flex-col gap-3">
        {macroRows.map((macro) => (
          <div key={macro.label} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[14px]">
              <span className="font-medium text-ink">{macro.label}</span>
              <span className="tabular-nums text-muted">
                <strong className="font-medium text-ink">{macro.value}</strong> · {macro.pct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-pill bg-surface">
              <div
                className={`h-full rounded-pill transition-[width] duration-fast ease-ui ${macro.barClass}`}
                style={{ width: `${Math.min(100, Math.max(4, macro.pct))}%` }}
              />
            </div>
          </div>
        ))}

        <div className="flex items-center justify-between border-t border-line pt-3 text-[14px]">
          <span className="font-medium text-ink">Dietary fiber</span>
          <span className="font-medium tabular-nums text-ink">
            {versionData.fiber_g} g
          </span>
        </div>
      </div>

      {/* Side-by-side comparison badge */}
      {normalVersion && healthyVersion && calorieDiff > 0 && (
        <div className="rounded-sm border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink">
          <span className="font-medium text-green">Healthy comparison:</span>{' '}
          Saves{' '}
          <strong className="font-medium">{calorieDiff} kcal</strong>
          {fatDiff > 0 ? (
            <>
              {' '}and <strong className="font-medium">{fatDiff} g fat</strong>
            </>
          ) : null}{' '}
          per serving vs Classic.
        </div>
      )}

      <p className="m-0 border-t border-line pt-3 text-[13px] text-muted">
        Values are estimates and not medical advice.
      </p>
    </Card>
  );
}
