import React from 'react';

/**
 * Accessible Classic / Healthy version toggle with a clear "What changed" callout banner.
 */
export function VersionToggle({
  activeVersion,
  hasHealthyVersion,
  hasNormalVersion,
  notes,
  onChange,
}) {
  const isHealthy = activeVersion === 'healthy';

  return (
    <div className="flex flex-col gap-4">
      <div
        className="inline-flex w-full rounded-sm border border-line-strong bg-surface p-1 sm:w-fit"
        role="group"
        aria-label="Choose recipe version"
      >
        <button
          type="button"
          disabled={!hasNormalVersion}
          aria-pressed={!isHealthy}
          onClick={() => onChange('normal')}
          className={`flex h-10 flex-1 cursor-pointer items-center justify-center rounded-[6px] px-4 text-[14px] font-medium transition-colors duration-fast sm:flex-initial disabled:cursor-not-allowed disabled:opacity-50 ${
            !isHealthy
              ? 'bg-card text-ink'
              : 'text-muted hover:text-ink'
          }`}
        >
          Normal version
        </button>

        <button
          type="button"
          disabled={!hasHealthyVersion}
          aria-pressed={isHealthy}
          onClick={() => onChange('healthy')}
          className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[6px] px-4 text-[14px] font-medium transition-colors duration-fast sm:flex-initial disabled:cursor-not-allowed disabled:opacity-50 ${
            isHealthy
              ? 'bg-green text-green-ink'
              : 'text-muted hover:text-ink'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${isHealthy ? 'bg-green-ink' : 'bg-green'}`}
            aria-hidden="true"
          />
          <span>Healthy version</span>
        </button>
      </div>

      {notes && (
        <div
          className={`rounded-md border px-4 py-3.5 text-[15px] leading-relaxed ${
            isHealthy
              ? 'border-green/30 bg-green-soft text-ink'
              : 'border-line bg-surface/80 text-ink'
          }`}
        >
          <span className="mr-1.5 font-medium text-ink">
            {isHealthy ? 'Healthy swap summary:' : 'Kitchen note:'}
          </span>
          <span className="text-ink/85">{notes}</span>
        </div>
      )}
    </div>
  );
}
