import React from 'react';
import { Button } from '../ui/Button';

/**
 * Navigation & view controls around the 3D Recipe Book:
 * Prev/Next arrows, page indicator, Close book, and Simple view toggle.
 */
export function BookControls({
  isOpen,
  isMobile,
  currentPage,
  totalPages,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onCloseBook,
  onSwitchToSimpleView,
}) {
  const leftNum = isMobile ? currentPage : currentPage % 2 === 0 ? currentPage - 1 : currentPage;
  const rightNum = isMobile ? leftNum : Math.min(totalPages, leftNum + 1);

  const pageLabel = isMobile
    ? `Page ${leftNum} of ${totalPages}`
    : leftNum === rightNum
      ? `Page ${leftNum} of ${totalPages}`
      : `Pages ${leftNum}–${rightNum} of ${totalPages}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-card px-4 py-3">
      <div className="flex items-center gap-2">
        {isOpen && (
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={!canPrev}
              onClick={onPrev}
              aria-label="Previous page"
              className="h-10 px-3.5 text-[14px]"
            >
              ← Prev
            </Button>

            <span
              className="min-w-[115px] text-center text-[13px] font-medium tabular-nums text-muted"
              aria-hidden="true"
            >
              {pageLabel}
            </span>

            <Button
              type="button"
              variant="secondary"
              disabled={!canNext}
              onClick={onNext}
              aria-label="Next page"
              className="h-10 px-3.5 text-[14px]"
            >
              Next →
            </Button>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        {isOpen && (
          <Button
            type="button"
            variant="ghost"
            onClick={onCloseBook}
            className="h-10 px-3.5 text-[14px]"
          >
            Close book
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          onClick={onSwitchToSimpleView}
          className="h-10 border border-line px-3.5 text-[14px]"
        >
          Simple view
        </Button>
      </div>
    </div>
  );
}
