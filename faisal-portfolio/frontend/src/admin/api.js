import { request } from '../lib/api.js';

const KEY = 'admin_token';
// sessionStorage: the session ends when the tab closes, and the token is never written to disk.
export const getToken = () => { try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setToken = (t) => { try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch { /* ignore */ } };

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

async function call(method, path, body) {
  try {
    return await request(method, `/admin${path}`, { body, token: getToken() });
  } catch (e) {
    if (e.status === 401) onUnauthorized();
    throw e;
  }
}

export const admin = {
  get: (p) => call('GET', p),
  post: (p, b) => call('POST', p, b ?? {}),
  put: (p, b) => call('PUT', p, b),
  patch: (p, b) => call('PATCH', p, b),
  del: (p) => call('DELETE', p),
  /** multipart upload. `kind` = image | video | pdf */
  upload: (path, file, kind, extra = {}) => {
    const fd = new FormData();
    Object.entries(extra).forEach(([k, v]) => fd.append(k, v));
    fd.append('file', file);
    return call('POST', `${path}${path.includes('?') ? '&' : '?'}kind=${kind}`, fd);
  },
};

export const auth = {
  login: (email, password) => request('POST', '/auth/login', { body: { email, password } }),
  me: () => request('GET', '/auth/me', { token: getToken() }),
  updateMe: (b) => request('PUT', '/auth/me', { body: b, token: getToken() }),
  password: (b) => request('POST', '/auth/password', { body: b, token: getToken() }),
  logout: () => request('POST', '/auth/logout', { body: {}, token: getToken() }).catch(() => {}),
};
