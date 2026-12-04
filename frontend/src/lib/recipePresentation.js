/**
 * Shared formatting and design-token helpers for recipe cards, suggestions, and detail views.
 */

const ACCENT_TOKEN_VARS = {
  '--color-accent': 'var(--color-accent)',
  '--color-green': 'var(--color-green)',
  '--color-yellow': 'var(--color-yellow)',
  '--color-dish-biryani': 'var(--color-dish-biryani)',
  '--color-dish-pizza': 'var(--color-dish-pizza)',
  '--color-dish-burger': 'var(--color-dish-burger)',
  '--color-dish-butter-chicken': 'var(--color-dish-butter-chicken)',
  '--color-dish-chicken-65': 'var(--color-dish-chicken-65)',
  '--color-dish-ramen': 'var(--color-dish-ramen)',
};

const HEX_TO_TOKEN_VAR = {
  '#d94e28': 'var(--color-accent)',
  '#2e7d4f': 'var(--color-green)',
  '#e8a825': 'var(--color-yellow)',
  '#d97706': 'var(--color-dish-biryani)',
  '#c83e2b': 'var(--color-dish-pizza)',
  '#b45309': 'var(--color-dish-burger)',
  '#e05d2a': 'var(--color-dish-butter-chicken)',
  '#b91c1c': 'var(--color-dish-chicken-65)',
  '#2f6b48': 'var(--color-dish-ramen)',
};

/**
 * Resolve a recipe's accent_color field safely to a CSS variable defined in tokens.css.
 */
export function resolveAccentCssVar(rawAccent) {
  if (!rawAccent) return 'var(--color-accent)';
  const cleaned = String(rawAccent).trim();
  if (ACCENT_TOKEN_VARS[cleaned]) {
    return ACCENT_TOKEN_VARS[cleaned];
  }
  const normalizedHex = cleaned.toLowerCase();
  if (HEX_TO_TOKEN_VAR[normalizedHex]) {
    return HEX_TO_TOKEN_VAR[normalizedHex];
  }
  return 'var(--color-accent)';
}

/**
 * Build a soft cover placeholder gradient tinted with the dish's token accent.
 */
export function getPlaceholderGradientStyle(accentColor) {
  const accentVar = resolveAccentCssVar(accentColor);
  return {
    background: `linear-gradient(145deg, color-mix(in oklab, ${accentVar} 18%, var(--color-card)) 0%, color-mix(in oklab, ${accentVar} 34%, var(--color-surface)) 100%)`,
  };
}

/**
 * Format total minutes into clean cooking durations (e.g. "35 min" or "1 hr 15 min").
 */
export function formatDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${hours} hr` : `${hours} hr ${rem} min`;
}

/**
 * Format step timer seconds into a concise badge string (e.g. "20 min" or "90 sec").
 */
export function formatTimerSeconds(seconds) {
  if (seconds === null || seconds === undefined) return '';
  const total = Math.max(0, Math.round(Number(seconds)));
  if (total === 0) return '';
  if (total < 60) return `${total} sec`;
  const mins = Math.floor(total / 60);
  const remSec = total % 60;
  return remSec === 0 ? `${mins} min` : `${mins} min ${remSec} sec`;
}

export function formatDifficulty(difficulty) {
  if (!difficulty) return 'Medium';
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

export function formatDietLabel(dietType) {
  return dietType === 'veg' ? 'Veg' : 'Non-Veg';
}

const UNICODE_FRACTIONS = [
  [0.25, '¼'],
  [0.33, '⅓'],
  [0.5, '½'],
  [0.67, '⅔'],
  [0.75, '¾'],
];

/**
 * Scale an ingredient quantity proportionally to servings and format cleanly with fractions.
 */
export function formatScaledQuantity(baseQuantity, baseServings, targetServings) {
  if (baseQuantity === null || baseQuantity === undefined || baseQuantity === '') {
    return '';
  }

  const numericBase = Number(baseQuantity);
  const safeBaseServings = Math.max(1, Number(baseServings) || 1);
  const safeTargetServings = Math.max(1, Number(targetServings) || 1);

  if (Number.isNaN(numericBase) || numericBase <= 0) {
    return '';
  }

  const scaled = (numericBase * safeTargetServings) / safeBaseServings;
  const roundedHundredths = Math.round(scaled * 100) / 100;
  const whole = Math.floor(roundedHundredths + 1e-6);
  const frac = roundedHundredths - whole;

  if (frac < 0.08) {
    return whole === 0 ? String(Number(roundedHundredths.toFixed(1))) : String(whole);
  }
  if (frac > 0.92) {
    return String(whole + 1);
  }

  for (const [targetFrac, glyph] of UNICODE_FRACTIONS) {
    if (Math.abs(frac - targetFrac) <= 0.07) {
      return whole > 0 ? `${whole} ${glyph}` : glyph;
    }
  }

  return String(Number(scaled.toFixed(1)));
}
