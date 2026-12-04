import { apiRequest } from './api';

/**
 * Build a clean query string omitting empty/null/false optional filter params.
 */
function buildQueryString(params = {}) {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === false) {
      return;
    }
    search.set(key, String(value));
  });

  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
}

/**
 * Fetch paginated published recipes with optional filters.
 */
export function fetchRecipes(params = {}, options = {}) {
  const qs = buildQueryString(params);
  return apiRequest(`/recipes${qs}`, {
    method: 'GET',
    skipAuth: true,
    timeoutMs: 8000,
    ...options,
  });
}

/**
 * Fetch a single published recipe by its URL slug (both versions + ingredients + steps).
 */
export function fetchRecipeBySlug(slug, options = {}) {
  return apiRequest(`/recipes/${encodeURIComponent(slug)}`, {
    method: 'GET',
    skipAuth: true,
    timeoutMs: 8000,
    ...options,
  });
}

/**
 * Fetch published categories and cuisines with counts for filter controls.
 */
export function fetchCategories(options = {}) {
  return apiRequest('/categories', {
    method: 'GET',
    skipAuth: true,
    timeoutMs: 8000,
    ...options,
  });
}

/**
 * Full trigram-ranked search across title, ingredients, tags, and cuisine.
 */
export function searchRecipes(params = {}, options = {}) {
  const qs = buildQueryString(params);
  return apiRequest(`/search${qs}`, {
    method: 'GET',
    skipAuth: true,
    timeoutMs: 8000,
    ...options,
  });
}

/**
 * Live typeahead suggestions (max 6) for the Navbar search bar.
 */
export function suggestRecipes(query, options = {}) {
  const qs = buildQueryString({ q: query });
  return apiRequest(`/search/suggest${qs}`, {
    method: 'GET',
    skipAuth: true,
    timeoutMs: 5000,
    ...options,
  });
}
