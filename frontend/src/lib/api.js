import { firebaseAuth } from './firebase';

/**
 * Base URL for the FastAPI backend.
 * Falls back to http://localhost:8000 when VITE_API_URL is empty.
 */
const rawApiUrl = import.meta.env.VITE_API_URL?.trim();
export const API_BASE_URL = (rawApiUrl || 'http://localhost:8000').replace(/\/+$/, '');

async function resolveAuthHeader(skipAuth, forceRefresh = false) {
  if (skipAuth || !firebaseAuth) return null;

  // Wait briefly for Firebase to restore any persisted session on initial page load
  if (typeof firebaseAuth.authStateReady === 'function') {
    await firebaseAuth.authStateReady();
  }

  const currentUser = firebaseAuth.currentUser;
  if (!currentUser) return null;

  const token = await currentUser.getIdToken(forceRefresh);
  return token ? `Bearer ${token}` : null;
}

async function parseResponsePayload(response) {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
}

function buildApiError(response, payload) {
  const detail =
    typeof payload === 'object' && payload !== null
      ? payload.detail || payload.message
      : payload;
  const error = new Error(detail || `Request failed with status ${response.status}`);
  error.status = response.status;
  error.payload = payload;
  return error;
}

/**
 * Fetch wrapper around VITE_API_URL.
 * Automatically attaches `Authorization: Bearer <Firebase ID token>` when signed in,
 * and retries once with a force-refreshed token if the backend responds with 401.
 *
 * @param {string} path - API route path (e.g. '/health', '/me')
 * @param {RequestInit & { timeoutMs?: number, skipAuth?: boolean }} [options]
 * @returns {Promise<any>}
 */
export async function apiRequest(path, options = {}) {
  const {
    timeoutMs = 5000,
    headers = {},
    skipAuth = false,
    ...restOptions
  } = options;

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const requestHeaders = {
      'Content-Type': 'application/json',
      ...headers,
    };

    const hasExplicitAuth =
      Boolean(requestHeaders.Authorization) || Boolean(requestHeaders.authorization);

    if (!skipAuth && !hasExplicitAuth) {
      const authHeader = await resolveAuthHeader(false, false);
      if (authHeader) {
        requestHeaders.Authorization = authHeader;
      }
    }

    let response = await fetch(url, {
      ...restOptions,
      headers: requestHeaders,
      signal: options.signal || controller.signal,
    });

    // If a token expired right before the call, force-refresh once and retry
    if (
      response.status === 401 &&
      !skipAuth &&
      !hasExplicitAuth &&
      firebaseAuth?.currentUser
    ) {
      const refreshedHeader = await resolveAuthHeader(false, true);
      if (refreshedHeader) {
        response = await fetch(url, {
          ...restOptions,
          headers: {
            ...requestHeaders,
            Authorization: refreshedHeader,
          },
          signal: options.signal || controller.signal,
        });
      }
    }

    const payload = await parseResponsePayload(response);

    if (!response.ok) {
      throw buildApiError(response, payload);
    }

    return payload;
  } finally {
    clearTimeout(timerId);
  }
}

/**
 * Calls GET /health on the backend to check API availability.
 *
 * @returns {Promise<{ status: string }>}
 */
export function checkHealth() {
  return apiRequest('/health', {
    method: 'GET',
    timeoutMs: 3500,
    skipAuth: true,
  });
}
