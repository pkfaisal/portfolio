import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/** Tiny History-API router: no dependency, works with the SPA rewrite in vercel.json. */
const Ctx = createContext({ path: '/', hash: '', navigate: () => {} });

const read = () => ({ path: window.location.pathname.replace(/\/+$/, '') || '/', hash: window.location.hash });

export function Router({ children }) {
  const [loc, setLoc] = useState(read);

  useEffect(() => {
    const onPop = () => setLoc(read());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // After every navigation: scroll to the hash target, or to the top.
  useEffect(() => {
    if (loc.hash) {
      const id = decodeURIComponent(loc.hash.slice(1));
      // wait a frame so lazily-rendered sections exist
      const t = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
      return () => cancelAnimationFrame(t);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    return undefined;
  }, [loc.path, loc.hash]);

  const navigate = useCallback((to, { replace = false } = {}) => {
    const url = new URL(to, window.location.origin);
    if (url.origin !== window.location.origin) {
      window.location.href = to;
      return;
    }
    const next = url.pathname + url.search + url.hash;
    if (next === window.location.pathname + window.location.search + window.location.hash) {
      if (url.hash) document.getElementById(url.hash.slice(1))?.scrollIntoView({ block: 'start' });
      return;
    }
    window.history[replace ? 'replaceState' : 'pushState']({}, '', next);
    setLoc(read());
  }, []);

  const value = useMemo(() => ({ ...loc, navigate }), [loc, navigate]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useRouter = () => useContext(Ctx);

/** Client-side link. Opens normally with modifier keys, targets, or external URLs. */
export function Link({ to, onClick, children, ...rest }) {
  const { navigate } = useRouter();
  const handle = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === '_blank') return;
    if (/^(https?:|mailto:|tel:)/i.test(to)) return;
    e.preventDefault();
    navigate(to);
  };
  return (
    <a href={to} onClick={handle} {...rest}>
      {children}
    </a>
  );
}

/** Match "/projects/:slug" style patterns. Returns params object or null. */
export function matchPath(pattern, path) {
  const a = pattern.split('/').filter(Boolean);
  const b = path.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}
