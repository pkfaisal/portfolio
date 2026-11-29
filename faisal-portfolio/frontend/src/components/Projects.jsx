import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '../lib/router.jsx';
import { useSite } from '../lib/site.jsx';
import { imgProps, safeHref } from '../lib/img.js';
import { useInView } from '../lib/hooks.js';
import { CoverArt, Icon, Reveal, SectionHead } from './ui.jsx';

/** GitHub + Live demo icon links; renders nothing for URLs that are not set (never invents links). */
export function ProjectLinks({ p, label = false }) {
  return (
    <span className="plinks">
      {p.githubUrl && <a className="icon-btn" href={safeHref(p.githubUrl)} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} on GitHub`}><Icon name="github" />{label && <span>GitHub</span>}</a>}
      {p.liveUrl && <a className="icon-btn" href={safeHref(p.liveUrl)} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} live demo`}><Icon name="external" />{label && <span>Live demo</span>}</a>}
    </span>
  );
}

/** Project visual: uploaded image, else GitHub's preview image, else generative cover art. */
export function ProjectVisual({ p, sizes = '(min-width: 900px) 55vw, 100vw', eager = false }) {
  const [broken, setBroken] = useState(false);
  const src = p.mainImage || (p.github?.previewImage ?? '');
  if (!src || broken) return <CoverArt seed={p.slug || p.title} label={p.title} />;
  return <img {...imgProps(src, sizes)} alt={`${p.title} preview`} loading={eager ? 'eager' : 'lazy'} decoding="async" width="1200" height="750" onError={() => setBroken(true)} />;
}

function Scene({ p, index, total, onActive }) {
  const [ref, inView] = useInView({ threshold: 0.35 });
  const media = useRef(null);

  // keep the progress rail in sync with whichever scene is centred
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && onActive(index), { rootMargin: '-45% 0px -45% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [index, onActive, ref]);

  // subtle scroll parallax on the image + pointer-follow on hover devices
  useEffect(() => {
    const el = media.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const calc = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const k = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      el.style.setProperty('--py', `${(k * -26).toFixed(1)}px`);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc();
    window.addEventListener('scroll', on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); };
  }, []);

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = media.current.getBoundingClientRect();
    media.current.style.setProperty('--hx', (((e.clientX - r.left) / r.width - 0.5) * -22).toFixed(1) + 'px');
    media.current.style.setProperty('--hy', (((e.clientY - r.top) / r.height - 0.5) * -16).toFixed(1) + 'px');
  };
  const onLeave = () => { media.current.style.setProperty('--hx', '0px'); media.current.style.setProperty('--hy', '0px'); };

  const techs = p.technologies.slice(0, 5);
  return (
    <article ref={ref} className={`scene-p ${inView ? 'in' : ''} ${index % 2 ? 'alt' : ''}`} id={`project-${p.slug}`} aria-labelledby={`pt-${p.slug}`}>
      <Link to={`/projects/${p.slug}`} className="scene-media" data-cursor="view" aria-label={`Open ${p.title} case study`} onPointerMove={onMove} onPointerLeave={onLeave}>
        <div className="media-frame" ref={media}>
          <div className="media-inner"><ProjectVisual p={p} /></div>
          {techs.length > 0 && <div className="float-tags">{techs.map((t, i) => <span key={t} className="float-tag mono" style={{ '--n': i }}>{t}</span>)}</div>}
        </div>
      </Link>
      <div className="scene-info">
        <p className="scene-idx mono"><b>{String(index + 1).padStart(2, '0')}</b> / {String(total).padStart(2, '0')}{(p.category || p.year) && <span>{[p.category, p.year].filter(Boolean).join(' · ')}</span>}</p>
        <h3 id={`pt-${p.slug}`}><Link to={`/projects/${p.slug}`}>{p.title}</Link></h3>
        <p className="scene-desc">{p.summary}</p>
        {p.features.length > 0 && <ul className="scene-feat">{p.features.slice(0, 3).map((f) => <li key={f}>{f}</li>)}</ul>}
        {p.github && <p className="gh-meta mono"><span><Icon name="star" size={14} />{p.github.stars}</span><span><Icon name="fork" size={14} />{p.github.forks}</span>{p.github.language && <span>{p.github.language}</span>}</p>}
        <div className="scene-actions">
          <Link to={`/projects/${p.slug}`} className="btn btn-ghost btn-sm">View project<Icon name="arrow" size={16} /></Link>
          <ProjectLinks p={p} />
        </div>
      </div>
    </article>
  );
}

export default function Projects() {
  const { site } = useSite();
  const featuredId = site.projects.find((p) => p.featured)?.id;
  const all = useMemo(() => site.projects.filter((p) => p.id !== featuredId), [site.projects, featuredId]);
  const cats = useMemo(() => ['All', ...new Set(all.map((p) => p.category).filter(Boolean))], [all]);
  const [cat, setCat] = useState('All');
  const [active, setActive] = useState(0);
  const list = all.filter((p) => cat === 'All' || p.category === cat);
  useEffect(() => setActive(0), [cat]);

  if (all.length === 0) return null;
  return (
    <section id="projects" className="section projects" aria-labelledby="projects-title">
      <SectionHead no="06" label="Projects" title={<span id="projects-title">Things I have built.</span>} />
      {cats.length > 2 && (
        <Reveal className="seg" role="group" aria-label="Filter projects by category" delay={80}>
          {cats.map((c) => <button key={c} className={c === cat ? 'on' : ''} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}
        </Reveal>
      )}
      <div className="proj-layout">
        <aside className="proj-rail" aria-label="Project progress">
          <div className="rail-no mono"><b>{String(Math.min(active, list.length - 1) + 1).padStart(2, '0')}</b><span>/ {String(list.length).padStart(2, '0')}</span></div>
          <div className="rail-track" aria-hidden="true"><i style={{ '--p': list.length > 1 ? active / (list.length - 1) : 1 }} /></div>
          <ol className="rail-dots">
            {list.map((p, i) => (
              <li key={p.slug}><a href={`#project-${p.slug}`} className={i === active ? 'on' : ''} aria-label={`Go to ${p.title}`} onClick={(e) => { e.preventDefault(); document.getElementById(`project-${p.slug}`)?.scrollIntoView({ block: 'center' }); }} /></li>
            ))}
          </ol>
        </aside>
        <div className="proj-list">
          {list.map((p, i) => <Scene key={p.slug} p={p} index={i} total={list.length} onActive={setActive} />)}
        </div>
      </div>
    </section>
  );
}
