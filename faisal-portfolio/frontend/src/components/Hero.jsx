import { useEffect, useRef, useState } from 'react';
import { Link } from '../lib/router.jsx';
import { findSocial, githubUrl, useSite } from '../lib/site.jsx';
import { deviceTier } from '../lib/hooks.js';
import { downloadUrl } from '../lib/img.js';
import { Icon } from './ui.jsx';

/**
 * "Code -> Experience" scene: three layered browser windows (source, rendered result, live metric)
 * that respond to the pointer. Pure CSS 3D transforms, so there is no WebGL dependency:
 *  - high/mid tier devices: pointer parallax + idle float
 *  - low-power / reduced-motion / very small screens: static, flat composition
 */
function HeroScene({ profile, featured }) {
  const root = useRef(null);
  const [tier] = useState(deviceTier);
  const [lines, setLines] = useState(tier === 'low' ? 99 : 0);

  useEffect(() => {
    if (tier === 'low') return undefined;
    const t = setInterval(() => setLines((n) => (n >= 6 ? n : n + 1)), 380);
    return () => clearInterval(t);
  }, [tier]);

  useEffect(() => {
    const el = root.current;
    if (!el || tier === 'low' || !window.matchMedia('(hover: hover)').matches) return undefined;
    let raf = 0; let tx = 0; let ty = 0; let x = 0; let y = 0;
    const tick = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      el.style.setProperty('--mx', x.toFixed(3));
      el.style.setProperty('--my', y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [tier]);

  const code = [
    [['k', 'const'], ['', ' developer '], ['o', '='], ['', ' {']],
    [['', '  name: '], ['s', `'${profile.name}'`], ['', ',']],
    [['', '  role: '], ['s', `'${profile.title || 'Frontend Developer'}'`], ['', ',']],
    [['', '  stack: ['], ['s', "'React'"], ['', ', '], ['s', "'JavaScript'"], ['', '],']],
    [['', '  location: '], ['s', `'${(profile.location || '').split(',')[0]}'`], ['', ',']],
    [['', '};']],
    [['k', 'build'], ['', '('], ['', 'developer'], ['', ');']],
  ];
  const skills = ['HTML', 'CSS', 'JavaScript', 'React.js'];

  return (
    <div className={`scene tier-${tier}`} ref={root} aria-hidden="true">
      <div className="scene-glow" />
      <div className="win win-code">
        <div className="win-bar"><i /><i /><i /><span className="mono">portfolio.jsx</span></div>
        <pre className="mono">
          {code.map((l, i) => (
            <span key={i} className={`ln ${i < lines ? 'on' : ''}`}>
              <b>{i + 1}</b>
              {l.map(([c, t], j) => <span key={j} className={c}>{t}</span>)}
            </span>
          ))}
        </pre>
      </div>
      <div className="win win-ui">
        <div className="win-bar"><i /><i /><i /><span className="mono">localhost</span></div>
        <div className="ui-body">
          <span className="ui-avatar">{profile.name?.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
          <strong>{profile.name}</strong>
          <small>{profile.title}</small>
          <div className="ui-chips">{skills.map((s) => <em key={s}>{s}</em>)}</div>
          <div className="ui-bars"><i /><i /><i /></div>
        </div>
      </div>
      {featured?.metric && (
        <div className="win win-metric">
          <span className="mono">{featured.metric.label}</span>
          <strong>{featured.metric.value}</strong>
        </div>
      )}
      <div className="scene-chip chip-a mono">&lt;React /&gt;</div>
      <div className="scene-chip chip-b mono">{'{ css }'}</div>
    </div>
  );
}

function Words({ text, base = 0 }) {
  return text.split(' ').map((w, i) => (
    <span className="word" key={i}><span style={{ '--i': base + i }}>{w}</span>{' '}</span>
  ));
}

export default function Hero() {
  const { site } = useSite();
  const { profile, settings, resume } = site;
  const gh = githubUrl(site);
  const li = findSocial(site, 'linkedin');
  const featured = site.projects.find((p) => p.featured && p.metric) || null;
  const roles = profile.roles?.length ? profile.roles : [profile.title];
  const parts = (profile.name || '').split(' ');

  return (
    <section id="home" className="hero" aria-labelledby="hero-title">
      <div className="hero-grid">
        <div className="hero-copy">
          <p className="eyebrow mono"><i aria-hidden="true" />{settings.heroEyebrow || 'From code to experience'}</p>
          <h1 id="hero-title" className="hero-title" aria-label={profile.name}>
            {parts.map((p, i) => <span className="hero-line" key={i} aria-hidden="true"><Words text={p.toUpperCase()} base={i * 2} /></span>)}
          </h1>
          <ul className="hero-roles" aria-label="Roles">
            {roles.map((r, i) => <li key={r} style={{ '--i': i + 4 }}>{r}</li>)}
          </ul>
          <p className="hero-lede" style={{ '--i': 7 }}>{profile.tagline}</p>

          <div className="hero-cta" style={{ '--i': 8 }}>
            <Link to="/#projects" className="btn btn-solid">{settings.ctaPrimary || 'View My Projects'}<Icon name="arrow" /></Link>
            {resume?.url && <a className="btn btn-ghost" href={downloadUrl(resume.url)} download target="_blank" rel="noopener noreferrer"><Icon name="download" />{settings.ctaSecondary || 'Download CV'}</a>}
            <Link to="/#contact" className="btn btn-ghost">{settings.ctaContact || 'Contact Me'}</Link>
          </div>

          <div className="hero-social" style={{ '--i': 9 }}>
            {gh && <a href={gh} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Icon name="github" /><span>GitHub</span></a>}
            {li && <a href={li.url} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Icon name="linkedin" /><span>LinkedIn</span></a>}
            {profile.email && <a href={`mailto:${profile.email}`} aria-label="Email"><Icon name="mail" /><span>Email</span></a>}
          </div>
        </div>
        <HeroScene profile={profile} featured={featured} />
      </div>

      <a className="scroll-cue" href="#about" onClick={(e) => { e.preventDefault(); document.getElementById('about')?.scrollIntoView(); }} aria-label="Scroll to About">
        <span className="mono">Scroll</span><i aria-hidden="true" />
      </a>
    </section>
  );
}
