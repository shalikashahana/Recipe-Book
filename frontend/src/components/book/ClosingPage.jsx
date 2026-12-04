import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Last Spread Right Page: "What changed" note (Healthy) or "Serving idea" (Normal),
 * plus Back to Library action.
 */
export function ClosingPage({
  activeVersion = 'normal',
  notes = '',
  description = '',
}) {
  const isHealthy = activeVersion === 'healthy';

  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="flex flex-col gap-4">
        <div className="border-b border-line pb-3">
          <h2 className="m-0 font-display text-[22px] font-medium text-ink">
            {isHealthy ? 'What changed' : 'Serving idea'}
          </h2>
          <p className="m-0 text-[13px] text-muted">
            {isHealthy ? 'Lighter kitchen adjustments' : 'Finish and serve warm'}
          </p>
        </div>

        <div
          className={`rounded-md border p-4 text-[15px] leading-relaxed ${
            isHealthy
              ? 'border-green/30 bg-green-soft text-ink'
              : 'border-line bg-surface/75 text-ink'
          }`}
        >
          {isHealthy
            ? notes || 'Lower-oil preparation with balanced macros.'
            : description}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <Link to="/library" className="rb-btn rb-btn--primary w-full">
          Back to Library
        </Link>
      </div>
    </div>
  );
}
