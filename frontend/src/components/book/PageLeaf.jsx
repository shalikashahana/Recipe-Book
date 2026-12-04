import React from 'react';
import { motion } from 'framer-motion';

/**
 * Animated 3D turning page leaf that rotates around the center spine.
 * Uses GPU-only transform + opacity and falls back to a clean fade under reduced motion.
 */
export function PageLeaf({
  direction = 'next',
  frontContent,
  backContent,
  prefersReducedMotion = false,
  onComplete,
}) {
  if (prefersReducedMotion) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onAnimationComplete={onComplete}
        className="pointer-events-none absolute inset-0 z-30"
      />
    );
  }

  const isNext = direction === 'next';

  return (
    <motion.div
      aria-hidden="true"
      initial={{
        rotateY: isNext ? 0 : -180,
        skewY: 0,
      }}
      animate={{
        rotateY: isNext ? -180 : 0,
        skewY: [0, isNext ? -1.4 : 1.4, 0],
      }}
      transition={{
        duration: 0.52,
        ease: [0.22, 1, 0.36, 1],
      }}
      onAnimationComplete={onComplete}
      style={{
        transformOrigin: 'left center',
        transformStyle: 'preserve-3d',
      }}
      className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-1/2"
    >
      {/* Front face of turning leaf */}
      <div
        className="rb-paper-surface rb-book-backface-hidden absolute inset-0 overflow-hidden rounded-r-lg border border-line"
        style={{
          boxShadow: '-8px 0 24px color-mix(in oklab, var(--color-ink) 16%, transparent)',
        }}
      >
        {frontContent}
      </div>

      {/* Back face of turning leaf */}
      <div
        className="rb-paper-surface rb-book-backface-hidden absolute inset-0 overflow-hidden rounded-l-lg border border-line"
        style={{
          transform: 'rotateY(180deg)',
          boxShadow: '8px 0 24px color-mix(in oklab, var(--color-ink) 16%, transparent)',
        }}
      >
        {backContent}
      </div>
    </motion.div>
  );
}
