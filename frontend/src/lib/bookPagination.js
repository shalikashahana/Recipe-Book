/**
 * Pure pagination and spread-pairing functions for the 3D Recipe Book.
 * Kept framework-free so page-flow logic can be read and tested directly.
 */

const MAX_INGREDIENTS_PER_PAGE = 14;
const MAX_STEPS_PER_PAGE = 3;
const MAX_STEP_CHARS_PER_PAGE = 440;

/**
 * Group cooking steps into pages of 1-3 steps based on instruction length
 * so text stays comfortably readable without clipping.
 */
export function paginateSteps(steps = []) {
  if (!Array.isArray(steps) || steps.length === 0) return [];

  const pages = [];
  let currentBatch = [];
  let currentChars = 0;

  for (const step of steps) {
    const textLen =
      String(step.title || '').length + String(step.instruction || '').length;

    const wouldExceedCount = currentBatch.length >= MAX_STEPS_PER_PAGE;
    const wouldExceedChars =
      currentBatch.length >= 2 && currentChars + textLen > MAX_STEP_CHARS_PER_PAGE;

    if (currentBatch.length > 0 && (wouldExceedCount || wouldExceedChars)) {
      pages.push(currentBatch);
      currentBatch = [];
      currentChars = 0;
    }

    currentBatch.push(step);
    currentChars += textLen;
  }

  if (currentBatch.length > 0) {
    pages.push(currentBatch);
  }

  return pages;
}

/**
 * Build the ordered list of logical pages for a recipe + active version:
 * 1. Intro (photo/placeholder, title, description, meta chips)
 * 2. Ingredients (split if > 14 items)
 * 3..N. Method steps (2-3 per page)
 * N+1. Nutrition summary + SVG macro chart
 * N+2. Closing note ("What changed" or "Serving idea") + Back to Library
 */
export function buildBookPages(recipe, versionData, options = {}) {
  if (!recipe || !versionData) return [];

  const {
    activeVersion = 'normal',
    normalVersion = null,
    healthyVersion = null,
  } = options;

  const pages = [];

  // Page 1: Dish intro
  pages.push({
    id: 'intro',
    type: 'intro',
    recipe,
  });

  // Page 2+: Ingredients
  const ingredients = Array.isArray(versionData.ingredients)
    ? versionData.ingredients
    : [];
  if (ingredients.length <= MAX_INGREDIENTS_PER_PAGE) {
    pages.push({
      id: 'ingredients-1',
      type: 'ingredients',
      ingredients,
      isContinuation: false,
    });
  } else {
    for (let i = 0; i < ingredients.length; i += MAX_INGREDIENTS_PER_PAGE) {
      pages.push({
        id: `ingredients-${Math.floor(i / MAX_INGREDIENTS_PER_PAGE) + 1}`,
        type: 'ingredients',
        ingredients: ingredients.slice(i, i + MAX_INGREDIENTS_PER_PAGE),
        isContinuation: i > 0,
      });
    }
  }

  // Next pages: Method steps
  const stepBatches = paginateSteps(versionData.steps);
  stepBatches.forEach((batch, idx) => {
    pages.push({
      id: `steps-${idx + 1}`,
      type: 'steps',
      steps: batch,
      batchIndex: idx,
    });
  });

  // Ensure Tutorial spread starts on a left-hand page (even 0-based index)
  if (pages.length % 2 !== 0) {
    pages.push({
      id: 'kitchen-note',
      type: 'kitchen-note',
      recipe,
    });
  }

  // Tutorial spread: Left = main player, Right = alternatives + Search on YouTube
  pages.push({
    id: 'tutorial-player',
    type: 'tutorial-player',
    recipeTitle: recipe.title || 'Recipe',
  });

  pages.push({
    id: 'tutorial-alternatives',
    type: 'tutorial-alternatives',
    recipeTitle: recipe.title || 'Recipe',
  });

  // Second-to-last page: Nutrition
  pages.push({
    id: 'nutrition',
    type: 'nutrition',
    activeVersion,
    versionData,
    normalVersion,
    healthyVersion,
  });

  // Last page: Closing note + Back to Library
  pages.push({
    id: 'closing',
    type: 'closing',
    activeVersion,
    notes: versionData.notes || '',
    description: recipe.description || '',
  });

  return pages.map((page, index) => ({
    ...page,
    pageNumber: index + 1,
  }));
}

/**
 * Pair flat pages into 2-page spreads for desktop/tablet view.
 * Returns an array of { spreadIndex, left, right } objects.
 */
export function pairPagesIntoSpreads(pages = []) {
  const spreads = [];
  for (let i = 0; i < pages.length; i += 2) {
    spreads.push({
      spreadIndex: Math.floor(i / 2),
      left: pages[i] || null,
      right: pages[i + 1] || null,
    });
  }
  return spreads;
}

/**
 * Clamp a 1-based page number from ?p= into valid range [1, totalPages].
 */
export function clampPageNumber(rawPage, totalPages) {
  if (!totalPages || totalPages < 1) return 1;
  const parsed = Number.parseInt(String(rawPage || '1'), 10);
  if (Number.isNaN(parsed) || parsed < 1) return 1;
  if (parsed > totalPages) return totalPages;
  return parsed;
}
