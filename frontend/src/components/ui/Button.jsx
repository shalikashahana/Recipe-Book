import React from 'react';

/**
 * Small inline spinner used by loading buttons, inputs, and chips.
 */
export function Spinner({ size = 16 }) {
  return (
    <svg
      className="animate-spin shrink-0"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2.5"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Consistent button component supporting primary, secondary, and ghost variants
 * with hover, focus, and loading states.
 *
 * @param {object} props
 * @param {'primary' | 'secondary' | 'ghost'} [props.variant='primary']
 * @param {boolean} [props.loading=false]
 * @param {'rest' | 'hover' | 'focus'} [props.previewState] - Forces visual state for style guide inspection
 */
export function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  previewState,
  className = '',
  children,
  type = 'button',
  ...props
}) {
  const variantClass =
    variant === 'secondary'
      ? 'rb-btn--secondary'
      : variant === 'ghost'
        ? 'rb-btn--ghost'
        : 'rb-btn--primary';

  // Preview classes allow the /design style guide to display hover & focus states statically
  const previewClass =
    previewState === 'hover'
      ? variant === 'primary'
        ? 'bg-[color-mix(in_oklab,var(--color-action)_86%,var(--color-ink))] -translate-y-px'
        : variant === 'secondary'
          ? 'bg-[color-mix(in_oklab,var(--color-card)_94%,var(--color-ink))] border-[color-mix(in_oklab,var(--color-ink)_36%,transparent)] -translate-y-px'
          : 'bg-surface border-line -translate-y-px'
      : previewState === 'focus'
        ? 'outline-2 outline-action outline-offset-2'
        : '';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`rb-btn ${variantClass} ${previewClass} ${className}`.trim()}
      {...props}
    >
      {loading && <Spinner size={16} />}
      <span className="inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
