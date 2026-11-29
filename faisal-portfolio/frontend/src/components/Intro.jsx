import { useEffect, useState } from 'react';
import { useSite } from '../lib/site.jsx';
import { imgUrl } from '../lib/img.js';
import { prefersReducedMotion } from '../lib/hooks.js';

const KEY = 'fr-intro-seen';
const seen = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };

/** Short first-visit curtain: monogram/photo + name, then lifts away. Skipped for reduced motion and repeat visits. */
export default function Intro() {
  const { site } = useSite();
  const [phase, setPhase] = useState(() => (prefersReducedMotion() || seen() ? 'gone' : 'show'));

  useEffect(() => {
    if (phase === 'gone') return undefined;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    const a = setTimeout(() => setPhase('leave'), 1500);
    const b = setTimeout(() => setPhase('gone'), 2300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [phase === 'gone']); // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'gone') return null;
  const { profile } = site;
  const initials = profile.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className={`intro ${phase}`} aria-hidden="true">
      <div className="intro-inner">
        <span className="intro-mark">{profile.profileImage ? <img src={imgUrl(profile.profileImage, 200)} alt="" /> : initials}</span>
        <span className="intro-name">{profile.name}</span>
        <span className="intro-role mono">{profile.title || 'Developer'}</span>
        <i className="intro-bar" />
      </div>
    </div>
  );
}
