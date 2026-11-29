import { useEffect, useMemo, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { githubUrl, useSite, useTheme } from '../lib/site.jsx';
import { imgUrl } from '../lib/img.js';
import { Icon } from './ui.jsx';

export function hasGithubSection(site) {
  return Boolean(site.github?.username || site.projects?.some((p) => p.github));
}

export default function Nav() {
  const { site } = useSite();
  const { theme, toggle } = useTheme();
  const { path } = useRouter();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('home');
  const [solid, setSolid] = useState(false);

  const items = useMemo(
    () => [
      ['home', 'Home'], ['about', 'About'], ['skills', 'Skills'], ['projects', 'Projects'], ['education', 'Education'],
      ['certifications', 'Certifications'], ...(hasGithubSection(site) ? [['github', 'GitHub']] : []), ['resume', 'Resume'], ['contact', 'Contact'],
    ],
    [site]
  );

  // highlight the section currently in view
  useEffect(() => {
    if (path !== '/') return undefined;
    const els = items.map(([id]) => document.getElementById(id)).filter(Boolean);
    if (!('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-45% 0px -50% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items, path]);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  // mobile menu: lock scroll, close on Escape
  useEffect(() => {
    document.body.classList.toggle('no-scroll', open);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.classList.remove('no-scroll'); };
  }, [open]);
  useEffect(() => setOpen(false), [path]);

  const gh = githubUrl(site);
  const name = site.profile.name || 'Faisal Ramzan';
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <>
      <header className={`nav ${solid ? 'solid' : ''}`}>
        <div className="nav-inner">
          <Link to="/" className="brand" aria-label={`${name} - home`}>
            <span className="brand-mark" aria-hidden="true">{site.profile.profileImage ? <img src={imgUrl(site.profile.profileImage, 160)} alt="" width="36" height="36" decoding="async" /> : initials}</span>
            <span className="brand-name">{name.toUpperCase()}</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            {items.map(([id, label]) => (
              <Link key={id} to={`/#${id}`} className={active === id && path === '/' ? 'on' : ''} aria-current={active === id && path === '/' ? 'true' : undefined}>
                {label}
              </Link>
            ))}
          </nav>

          <div className="nav-right">
            {gh && (
              <a className="icon-btn nav-gh" href={gh} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile">
                <Icon name="github" />
              </a>
            )}
            <Link to="/#contact" className="btn btn-sm btn-solid nav-contact">{site.settings.ctaContact || 'Contact Me'}</Link>
            <Link to="/admin/login" className="icon-btn nav-admin" aria-label="Admin login" title="Admin login"><Icon name="lock" /></Link>
            <button className="icon-btn" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <button className={`icon-btn menu-btn ${open ? 'open' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'}>
              <span /><span />
            </button>
          </div>
        </div>
      </header>

      <div id="mobile-menu" className={`mobile-menu ${open ? 'open' : ''}`} aria-hidden={!open} inert={!open}>
        <nav aria-label="Mobile">
          {items.map(([id, label], i) => (
            <Link key={id} to={`/#${id}`} style={{ '--i': i }} onClick={() => setOpen(false)}>
              <span className="mono">{String(i + 1).padStart(2, '0')}</span>{label}
            </Link>
          ))}
        </nav>
        {gh && <a className="mm-foot" href={gh} target="_blank" rel="noopener noreferrer"><Icon name="github" /> GitHub</a>}
      </div>
    </>
  );
}
