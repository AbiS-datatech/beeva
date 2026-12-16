/**
 * Single place for talking to the Flask API.
 * - Adds the JWT from Local Storage to every request.
 * - Unwraps { data, meta } responses and normalises every failure into an ApiError.
 * - Reports expired or invalid sessions through a handler registered by AuthProvider.
 */

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '') + '/api';
const TOKEN_KEY = 'beeva.token';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'error', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const tokenStore = {
  get: () => {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // Storage blocked: the session lasts only until the page reloads.
    }
  },
  clear: () => {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore
    }
  },
};

let sessionExpiredHandler = null;
export const onSessionExpired = (handler) => {
  sessionExpiredHandler = handler;
};

const SESSION_CODES = new Set(['token_expired', 'invalid_token']);

function buildUrl(path, params) {
  const url = new URL(`${BASE_URL}${path}`, window.location.origin);
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (Array.isArray(value)) value.forEach((item) => url.searchParams.append(key, item));
    else if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  return url.toString();
}

export async function request(method, path, { params, body, auth = true, raw = false } = {}) {
  const headers = { Accept: 'application/json' };
  const token = auth ? tokenStore.get() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(buildUrl(path, params), { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError('Cannot reach the BÉEVA server. Check your connection and that the backend is running.', { code: 'network_error' });
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON body
  }

  if (!response.ok) {
    const error = payload?.error;
    if (response.status === 401 && token && SESSION_CODES.has(error?.code)) sessionExpiredHandler?.(error.code);
    throw new ApiError(error?.message ?? `Request failed (${response.status}).`, {
      status: response.status,
      code: error?.code ?? 'http_error',
      details: error?.details ?? null,
    });
  }
  if (payload === null || typeof payload !== 'object' || !('data' in payload)) {
    throw new ApiError('The server sent an unexpected response.', { status: response.status, code: 'invalid_response' });
  }
  return raw ? payload : payload.data;
}

export const api = {
  get: (path, params, options) => request('GET', path, { params, ...options }),
  post: (path, body, options) => request('POST', path, { body: body ?? {}, ...options }),
  put: (path, body) => request('PUT', path, { body }),
  patch: (path, body) => request('PATCH', path, { body: body ?? {} }),
  delete: (path) => request('DELETE', path),
  /** Like get(), but returns { data, meta } for paginated endpoints. */
  page: (path, params) => request('GET', path, { params, raw: true }),
};

/** Turns an ApiError (or anything else) into a message that is safe to show to a shopper. */
export const errorMessage = (error) => (error instanceof ApiError ? error.message : 'Something went wrong. Please try again.');
