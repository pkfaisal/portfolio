import { useEffect } from 'react';

const SITE_URL = (import.meta.env.VITE_SITE_URL || '').replace(/\/$/, '');

function setMeta(attr, key, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** Updates title, description, canonical, Open Graph / Twitter tags and JSON-LD for the current view. */
export function useSeo({ title, description, image, path = '/', jsonLd, keywords }) {
  useEffect(() => {
    const base = SITE_URL || window.location.origin;
    const url = base + path;
    if (title) document.title = title;
    setMeta('name', 'description', description);
    if (keywords?.length) setMeta('name', 'keywords', keywords.join(', '));
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    if (image) {
      const abs = /^https?:\/\//.test(image) ? image : base + image;
      setMeta('property', 'og:image', abs);
      setMeta('name', 'twitter:image', abs);
    }
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;

    let script = document.getElementById('ld-json');
    if (jsonLd) {
      if (!script) {
        script = document.createElement('script');
        script.id = 'ld-json';
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(jsonLd);
    } else script?.remove();
  }, [title, description, image, path, jsonLd, keywords]);
}

export const siteBase = () => SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '');
