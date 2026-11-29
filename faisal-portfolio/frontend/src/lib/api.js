// In production set VITE_API_URL=https://<your-render-service>.onrender.com/api (see README).
// In development it is empty and Vite proxies /api to the local backend.
export const API = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const API_ORIGIN = API.startsWith('http') ? new URL(API).origin : '';

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function request(method, path, { body, token, signal } = {}) {
  const headers = {};
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers,
      signal,
      body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.message || `Request failed (${res.status})`, res.status, data?.errors);
  return data;
}

export const publicApi = {
  site: (signal) => request('GET', '/public/site', { signal }),
  project: (slug, signal) => request('GET', `/public/projects/${encodeURIComponent(slug)}`, { signal }),
  contact: (payload) => request('POST', '/public/contact', { body: payload }),
};

/** Uploaded files saved on the API's local disk are served by the API origin. */
export const assetUrl = (u) => (u && u.startsWith('/uploads/') ? API_ORIGIN + u : u || '');
