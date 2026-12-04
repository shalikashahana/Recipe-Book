import React from 'react';

/**
 * Single warm-textured paper page inside the 3D Recipe Book.
 * Handles internal scrolling cleanly so long content is never clipped.
 */
export function BookPage({
  side = 'left',
  pageNumber,
  totalPages,
  pageRef,
  children,
}) {
  const isLeft = side === 'left';
  const isSingle = side === 'single';

  const cornerClasses = isSingle
    ? 'rounded-lg border border-line'
    : isLeft
      ? 'rounded-l-lg rounded-r-[2px] border border-r-0 border-line'
      : 'rounded-r-lg rounded-l-[2px] border border-l-0 border-line';

  const spineShadowStyle = isSingle
    ? undefined
    : isLeft
      ? {
          background:
            'linear-gradient(90deg, transparent 0%, color-mix(in oklab, var(--color-ink) 8%, transparent) 100%)',
        }
      : {
          background:
            'linear-gradient(270deg, transparent 0%, color-mix(in oklab, var(--color-ink) 8%, transparent) 100%)',
        };

  return (
    <article
      ref={pageRef}
      tabIndex={-1}
      className={`rb-paper-surface relative flex h-full flex-col overflow-hidden focus:outline-none ${cornerClasses}`}
    >
      {/* Subtle paper grain */}
      <div className="rb-paper-noise pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* Center spine crease shadow */}
      {!isSingle && (
        <div
          className={`pointer-events-none absolute inset-y-0 z-10 w-7 ${
            isLeft ? 'right-0' : 'left-0'
          }`}
          style={spineShadowStyle}
          aria-hidden="true"
        />
      )}

      {/* Scrollable page body */}
      <div className="rb-page-scroll relative z-0 flex-1 overflow-y-auto px-5 pt-5 pb-3 sm:px-7 sm:pt-6">
        {children}
      </div>

      {/* Page number footer */}
      <footer className="relative z-0 flex items-center justify-between border-t border-line/70 px-5 py-2.5 text-[12px] font-medium tabular-nums text-muted sm:px-7">
        <span>Recipe Book</span>
        {pageNumber && totalPages ? (
          <span>
            {pageNumber} / {totalPages}
          </span>
        ) : null}
      </footer>
    </article>
  );
}
