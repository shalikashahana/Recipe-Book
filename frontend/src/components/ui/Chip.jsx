import React from 'react';
import { Spinner } from './Button';

/**
 * Filter / category pill chip with hover, focus, active, and loading states.
 *
 * @param {object} props
 * @param {boolean} [props.selected=false]
 * @param {boolean} [props.loading=false]
 * @param {'rest' | 'hover' | 'focus'} [props.previewState]
 */
export function Chip({
  selected = false,
  loading = false,
  disabled = false,
  previewState,
  className = '',
  children,
  type = 'button',
  ...props
}) {
  const previewClass =
    previewState === 'hover'
      ? selected
        ? 'opacity-90'
        : 'bg-surface border-[color-mix(in_oklab,var(--color-ink)_36%,transparent)]'
      : previewState === 'focus'
        ? 'outline-2 outline-action outline-offset-2'
        : '';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-pressed={selected}
      aria-busy={loading || undefined}
      data-selected={selected ? 'true' : 'false'}
      className={`rb-chip ${previewClass} ${className}`.trim()}
      {...props}
    >
      {loading && <Spinner size={14} />}
      <span>{children}</span>
    </button>
  );
}
