import React, { useId } from 'react';
import { Spinner } from './Button';

/**
 * Accessible text input with visible label above, hairline border,
 * focus ring, error hint, and optional loading spinner.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} [props.loading=false]
 * @param {string} [props.error]
 * @param {string} [props.hint]
 * @param {'rest' | 'hover' | 'focus'} [props.previewState]
 */
export function Input({
  label,
  id,
  loading = false,
  error = '',
  hint = '',
  previewState,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const messageId = `${inputId}-message`;

  const previewClass =
    previewState === 'hover'
      ? 'border-[color-mix(in_oklab,var(--color-ink)_44%,transparent)]'
      : previewState === 'focus'
        ? 'border-action shadow-[var(--shadow-focus)]'
        : '';

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label
          htmlFor={inputId}
          className="text-[14px] font-medium text-ink"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || hint ? messageId : undefined}
          aria-busy={loading || undefined}
          className={`rb-input ${loading ? 'pr-10' : ''} ${error ? 'border-error border-2' : ''} ${previewClass} ${className}`.trim()}
          {...props}
        />
        {loading && (
          <span
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          >
            <Spinner size={16} />
          </span>
        )}
      </div>
      {(error || hint) && (
        <p
          id={messageId}
          className={`m-0 text-[13px] ${error ? 'font-medium text-error' : 'text-muted'}`}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}
