import React from 'react';

/**
 * Hairline container card following the taste skill's 2-level nesting rule:
 * crisp 1px border at rest, 2px lift and whisper shadow only on interactive hover.
 *
 * @param {object} props
 * @param {boolean} [props.interactive=false]
 * @param {boolean} [props.loading=false]
 * @param {'rest' | 'hover' | 'focus'} [props.previewState]
 * @param {string} [props.accentColor] - Optional top accent hairline color (e.g. a dish accent)
 */
export function Card({
  interactive = false,
  loading = false,
  previewState,
  accentColor,
  className = '',
  children,
  ...props
}) {
  const previewClass =
    previewState === 'hover'
      ? '-translate-y-0.5 border-line-strong shadow-hover'
      : previewState === 'focus'
        ? 'outline-2 outline-action outline-offset-2'
        : '';

  return (
    <div
      tabIndex={interactive || previewState === 'focus' ? 0 : undefined}
      aria-busy={loading || undefined}
      className={`rb-card relative overflow-hidden ${interactive ? 'rb-card--interactive cursor-pointer' : ''} ${previewClass} ${className}`.trim()}
      {...props}
    >
      {accentColor && (
        <div
          className="absolute inset-x-0 top-0 h-1"
          style={{ backgroundColor: accentColor }}
          aria-hidden="true"
        />
      )}

      {loading ? (
        <div className="flex flex-col gap-3 animate-pulse" aria-label="Loading card">
          <div className="h-4 w-24 rounded-sm bg-surface" />
          <div className="h-6 w-3/4 rounded-sm bg-surface" />
          <div className="h-4 w-full rounded-sm bg-surface" />
          <div className="h-4 w-2/3 rounded-sm bg-surface" />
        </div>
      ) : (
        children
      )}
    </div>
  );
}
