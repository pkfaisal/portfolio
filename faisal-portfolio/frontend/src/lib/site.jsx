import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import defaults from '../content/defaults.json';
import { publicApi } from './api.js';

const SiteCtx = createContext(null);
const ThemeCtx = createContext({ theme: 'light', toggle: () => {} });

const CACHE_KEY = 'site-cache-v1';

function initial() {
  // Show the last good API response immediately (instant repeat visits), else the CV-based defaults.
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (c?.profile?.name) return c;
  } catch { /* ignore */ }
  return defaults;
}

export function SiteProvider({ children }) {
  const [site, setSite] = useState(initial);
  const [status, setStatus] = useState('loading'); // loading | live | offline

  const load = useCallback((signal) => {
    publicApi
      .site(signal)
      .then((data) => {
        if (!data?.profile?.name) throw new Error('empty');
        setSite(data);
        setStatus('live');
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch { /* storage full/blocked */ }
      })
      .catch((e) => { if (e.name !== 'AbortError') setStatus('offline'); });
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    load(ac.signal);
    return () => ac.abort();
  }, [load]);

  // Accent colour from Website Settings
  useEffect(() => {
    const a = site.settings?.accent;
    if (/^#[0-9a-f]{6}$/i.test(a || '')) document.documentElement.style.setProperty('--accent', a);
  }, [site.settings?.accent]);

  const value = useMemo(() => ({ site, status, reload: () => load() }), [site, status, load]);
  return <SiteCtx.Provider value={value}>{children}</SiteCtx.Provider>;
}

export const useSite = () => useContext(SiteCtx);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'light');
  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    root.classList.add('theme-anim'); // smooth cross-fade only while switching
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch { /* ignore */ }
    setTheme(next);
    window.setTimeout(() => root.classList.remove('theme-anim'), 450);
  }, [theme]);
  return <ThemeCtx.Provider value={{ theme, toggle }}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);

/** Convenience lookups for social links. */
export const findSocial = (site, platform) => site.socials?.find((s) => s.platform === platform && s.url);
export function githubUrl(site) {
  return site.github?.profileUrl || findSocial(site, 'github')?.url || '';
}
