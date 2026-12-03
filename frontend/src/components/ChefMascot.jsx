import React, { useEffect, useRef, useState } from 'react';

/* global __HAS_CHEF_GIF__ */
const HAS_CHEF_GIF =
  typeof __HAS_CHEF_GIF__ !== 'undefined' && Boolean(__HAS_CHEF_GIF__);

/**
 * Friendly Chef Mascot component (toque cap, apron, waving spatula).
 *
 * Supports subtle login-state reactions via `mood` ('idle' | 'happy' | 'sad' | 'confused')
 * and `waveKey` (increment to trigger a friendly spatula wave).
 *
 * Asset swap note:
 * To replace the placeholder SVG with your own animated mascot later,
 * simply save your file at `frontend/public/mascot/chef.gif` and restart Vite.
 */
export function ChefMascot({ className = '', mood = 'idle', waveKey = 0 }) {
  const containerRef = useRef(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);
  const [isWaving, setIsWaving] = useState(false);

  // Trigger a single friendly wave on mount and whenever `waveKey` increments
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    setIsWaving(false);
    const startTimer = setTimeout(() => setIsWaving(true), 60);
    const endTimer = setTimeout(() => setIsWaving(false), 1300);

    return () => {
      clearTimeout(startTimer);
      clearTimeout(endTimer);
    };
  }, [waveKey]);

  // Natural idle blink every ~4 seconds (skipped when reduced motion is enabled)
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let closeTimer = null;
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      closeTimer = setTimeout(() => setIsBlinking(false), 150);
    }, 4200);

    return () => {
      clearInterval(blinkInterval);
      if (closeTimer) clearTimeout(closeTimer);
    };
  }, []);

  // Cursor-following eyes on fine pointers; calm idle look-around on touch devices
  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    if (motionQuery.matches) {
      setEyeOffset({ x: 0, y: 0 });
      return undefined;
    }

    if (!pointerQuery.matches) {
      const lookSequence = [
        { x: 0, y: 0 },
        { x: 2.8, y: -0.8 },
        { x: 0, y: 0 },
        { x: -2.8, y: 0.6 },
      ];
      let step = 0;

      const touchTimer = setInterval(() => {
        step = (step + 1) % lookSequence.length;
        setEyeOffset(lookSequence[step]);
      }, 2200);

      return () => clearInterval(touchTimer);
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frameId = null;

    const handleMouseMove = (event) => {
      const el = containerRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height * 0.42;

      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const distance = Math.hypot(dx, dy) || 1;
      const clampedDist = Math.min(distance / 180, 1);

      const maxOffsetX = 4.2;
      const maxOffsetY = 3.0;

      targetX = (dx / distance) * maxOffsetX * clampedDist;
      targetY = (dy / distance) * maxOffsetY * clampedDist;
    };

    const animateEyes = () => {
      currentX += (targetX - currentX) * 0.16;
      currentY += (targetY - currentY) * 0.16;
      setEyeOffset({
        x: Number(currentX.toFixed(2)),
        y: Number(currentY.toFixed(2)),
      });
      frameId = requestAnimationFrame(animateEyes);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    frameId = requestAnimationFrame(animateEyes);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, []);

  if (HAS_CHEF_GIF) {
    return (
      <div
        ref={containerRef}
        className={`relative flex items-center justify-center ${className}`.trim()}
      >
        <img
          src="/mascot/chef.gif"
          alt={`Animated Recipe Book chef mascot (${mood})`}
          className="h-56 w-56 object-contain select-none sm:h-64 sm:w-64"
        />
      </div>
    );
  }

  // Facial reaction geometry driven by mood prop
  const cheekOpacity = mood === 'happy' ? 0.34 : mood === 'sad' ? 0.12 : 0.22;

  const mouthPath =
    mood === 'happy'
      ? 'M113 130 Q130 148 147 130'
      : mood === 'sad'
        ? 'M118 140 Q130 131 142 140'
        : mood === 'confused'
          ? 'M118 136 Q125 133 131 136 Q137 139 143 134'
          : 'M117 132 Q130 144 143 132';

  const leftBrowPath =
    mood === 'happy'
      ? 'M102 94 Q111 88 119 94'
      : mood === 'sad'
        ? 'M102 99 Q111 94 119 92'
        : mood === 'confused'
          ? 'M102 93 Q111 89 119 93'
          : 'M102 97 Q111 93 119 97';

  const rightBrowPath =
    mood === 'happy'
      ? 'M141 94 Q149 88 158 94'
      : mood === 'sad'
        ? 'M141 92 Q149 94 158 99'
        : mood === 'confused'
          ? 'M141 97 Q149 98 158 96'
          : 'M141 97 Q149 93 158 97';

  const moodLabel =
    mood === 'happy'
      ? 'Recipe Book chef mascot smiling and waving'
      : mood === 'sad'
        ? 'Recipe Book chef mascot looking sad'
        : mood === 'confused'
          ? 'Recipe Book chef mascot looking confused'
          : 'Recipe Book chef mascot wearing a chef cap and apron, holding a spatula';

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center justify-center select-none ${className}`.trim()}
    >
      <svg
        viewBox="0 0 260 260"
        className="h-56 w-56 sm:h-64 sm:w-64"
        role="img"
        aria-label={moodLabel}
      >
        {/* Warm studio backdrop disc */}
        <circle
          cx="130"
          cy="144"
          r="98"
          fill="var(--color-surface)"
          stroke="var(--color-line)"
          strokeWidth="1.5"
        />

        {/* Soft floor shadow */}
        <ellipse
          cx="130"
          cy="236"
          rx="62"
          ry="9"
          fill="var(--color-ink)"
          opacity="0.1"
        />

        {/* Chef Apron & Torso */}
        <path
          d="M78 228 C78 178, 92 160, 130 160 C168 160, 182 178, 182 228 Z"
          fill="var(--color-card)"
          stroke="var(--color-ink)"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Apron neck strap & waist tie in main saffron-tomato accent */}
        <path
          d="M104 162 L106 145 M156 162 L154 145"
          stroke="var(--color-accent)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M84 196 Q130 202 176 196"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Apron pocket with subtle recipe book emblem */}
        <path
          d="M112 204 H148 V221 C148 225 144 228 140 228 H120 C116 228 112 225 112 221 Z"
          fill="var(--color-surface)"
          stroke="var(--color-ink)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M122 212 L130 215 L138 212 M130 215 V223"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Left resting hand */}
        <circle
          cx="76"
          cy="202"
          r="11"
          fill="var(--color-mascot-skin)"
          stroke="var(--color-ink)"
          strokeWidth="3"
        />

        {/* Right waving arm + Spatula */}
        <g
          className={isWaving ? 'mascot-wave-arm' : ''}
          style={{ transformOrigin: '166px 176px' }}
        >
          <path
            d="M168 176 Q192 168 202 146"
            fill="none"
            stroke="var(--color-card)"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M168 176 Q192 168 202 146"
            fill="none"
            stroke="var(--color-ink)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="204"
            y1="144"
            x2="217"
            y2="112"
            stroke="var(--color-dish-burger)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect
            x="208"
            y="82"
            width="24"
            height="30"
            rx="5"
            transform="rotate(20 220 97)"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeWidth="2.5"
          />
          <line
            x1="217"
            y1="91"
            x2="214"
            y2="102"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="224"
            y1="93"
            x2="221"
            y2="104"
            stroke="var(--color-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle
            cx="203"
            cy="144"
            r="11"
            fill="var(--color-mascot-skin)"
            stroke="var(--color-ink)"
            strokeWidth="3"
          />
        </g>

        {/* Chef Head */}
        <rect
          x="86"
          y="78"
          width="88"
          height="78"
          rx="40"
          fill="var(--color-mascot-skin)"
          stroke="var(--color-ink)"
          strokeWidth="3"
        />

        {/* Soft rosy cheeks */}
        <ellipse
          cx="103"
          cy="126"
          rx="8"
          ry="4.5"
          fill="var(--color-accent)"
          opacity={cheekOpacity}
        />
        <ellipse
          cx="157"
          cy="126"
          rx="8"
          ry="4.5"
          fill="var(--color-accent)"
          opacity={cheekOpacity}
        />

        {/* Expressive mouth */}
        <path
          d={mouthPath}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Eyes group (sclera + cursor-tracked pupils + blink) */}
        <g
          style={{
            transform: isBlinking ? 'scaleY(0.1)' : 'scaleY(1)',
            transformOrigin: '130px 113px',
            transition: 'transform 110ms ease-out',
          }}
        >
          <ellipse
            cx="111"
            cy="113"
            rx="10"
            ry="11"
            fill="var(--color-card)"
            stroke="var(--color-ink)"
            strokeWidth="2.5"
          />
          <ellipse
            cx="149"
            cy="113"
            rx="10"
            ry="11"
            fill="var(--color-card)"
            stroke="var(--color-ink)"
            strokeWidth="2.5"
          />

          <g transform={`translate(${eyeOffset.x}, ${eyeOffset.y})`}>
            <circle cx="111" cy="113" r="4.6" fill="var(--color-ink)" />
            <circle cx="109.5" cy="111" r="1.6" fill="var(--color-card)" />

            <circle cx="149" cy="113" r="4.6" fill="var(--color-ink)" />
            <circle cx="147.5" cy="111" r="1.6" fill="var(--color-card)" />
          </g>
        </g>

        {/* Expressive eyebrows */}
        <path
          d={leftBrowPath}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d={rightBrowPath}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Chef Toque Cap */}
        <path
          d="M84 82 C70 68, 72 44, 92 42 C96 24, 122 18, 130 24 C138 18, 164 24, 168 42 C188 44, 190 68, 176 82 Z"
          fill="var(--color-card)"
          stroke="var(--color-ink)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M108 42 Q111 58 110 72 M130 36 V72 M152 42 Q149 58 150 72"
          fill="none"
          stroke="var(--color-line-strong)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <rect
          x="84"
          y="74"
          width="92"
          height="14"
          rx="5"
          fill="var(--color-card)"
          stroke="var(--color-ink)"
          strokeWidth="3"
        />
        <line
          x1="88"
          y1="81"
          x2="172"
          y2="81"
          stroke="var(--color-accent)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
