import { useEffect, useMemo, useState } from 'react';
import { Link } from '../lib/router.jsx';
import { useSite } from '../lib/site.jsx';
import { publicApi } from '../lib/api.js';
import { imgUrl, safeHref } from '../lib/img.js';
import { siteBase, useSeo } from '../lib/seo.js';
import { Gallery, VideoPlayer } from '../components/Media.jsx';
import { ProjectVisual } from '../components/Projects.jsx';
import { Icon, Reveal } from '../components/ui.jsx';

const Block = ({ n, title, children, delay = 0 }) => (
  <Reveal as="section" className="cs-block" delay={delay}>
    <h2><span className="mono">{n}</span>{title}</h2>
    {children}
  </Reveal>
);
const Prose = ({ text }) => text.split(/\n{2,}/).map((para, i) => <p key={i} className="prose">{para}</p>);

export default function ProjectPage({ slug }) {
  const { site } = useSite();
  const fromSite = site.projects.find((p) => p.slug === slug);
  const [fetched, setFetched] = useState(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    setMissing(false);
    if (fromSite) return undefined;
    const ac = new AbortController();
    publicApi.project(slug, ac.signal).then(setFetched).catch((e) => e.name !== 'AbortError' && setMissing(true));
    return () => ac.abort();
  }, [slug, fromSite]);

  const p = fromSite || fetched;
  const idx = site.projects.findIndex((x) => x.slug === slug);
  const next = idx >= 0 ? site.projects[(idx + 1) % site.projects.length] : null;

  const gallery = useMemo(() => [...new Set([p?.mainImage, ...(p?.screenshots || []), ...(p?.relatedImages || [])].filter(Boolean))], [p]);
  const jsonLd = useMemo(() => p && ({
    '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.title, description: p.summary,
    url: `${siteBase()}/projects/${p.slug}`, author: { '@type': 'Person', name: site.profile.name },
    ...(p.year ? { dateCreated: p.year } : {}), ...(p.technologies?.length ? { keywords: p.technologies.join(', ') } : {}),
    ...(p.mainImage ? { image: imgUrl(p.mainImage, 1200) } : {}),
  }), [p, site.profile.name]);

  useSeo({
    title: p ? `${p.title} | ${site.profile.name}` : `Project | ${site.profile.name}`,
    description: p?.summary?.slice(0, 200) || site.settings.metaDescription,
    image: p?.mainImage ? imgUrl(p.mainImage, 1200) : site.settings.seo?.ogImage,
    path: `/projects/${slug}`, jsonLd,
  });

  if (missing) {
    return (
      <main id="main" className="section notfound"><h1>Project not found</h1><p className="muted">It may be unpublished or the link is wrong.</p><Link className="btn btn-solid" to="/#projects">Back to projects</Link></main>
    );
  }
  if (!p) return <main id="main" className="section" aria-busy="true"><p className="muted">Loading project…</p></main>;

  const cs = p.caseStudy || {};
  const hasCase = cs.overview || cs.challenges || cs.solutions || cs.results;
  let n = 0;
  const no = () => String(++n).padStart(2, '0');

  return (
    <main id="main" className="pp">
      <header className="pp-hero">
        <Link to="/#projects" className="back mono"><Icon name="prev" size={16} />All projects</Link>
        <p className="meta mono">{[p.category, p.year].filter(Boolean).join(' · ')}</p>
        <h1>{p.title}</h1>
        <p className="lead">{p.summary}</p>
        <div className="pp-cta">
          {p.githubUrl && <a className="btn btn-solid" href={safeHref(p.githubUrl)} target="_blank" rel="noopener noreferrer"><Icon name="github" />GitHub</a>}
          {p.liveUrl && <a className="btn btn-ghost" href={safeHref(p.liveUrl)} target="_blank" rel="noopener noreferrer"><Icon name="external" />Live Demo</a>}
        </div>
        {p.metric && <div className="metric"><strong>{p.metric.value}</strong><span className="mono">{p.metric.label}</span></div>}
        <div className="pp-visual"><ProjectVisual p={p} eager sizes="(min-width: 1200px) 1100px, 100vw" /></div>
      </header>

      <div className="pp-body">
        {p.technologies?.length > 0 && (
          <Block n={no()} title="Technology stack"><div className="tags">{p.technologies.map((t, i) => <span key={t} className="tag" style={{ '--i': i }}>{t}</span>)}</div></Block>
        )}
        {p.features?.length > 0 && (
          <Block n={no()} title="Features"><ul className="feat-list">{p.features.map((f) => <li key={f}>{f}</li>)}</ul></Block>
        )}
        {cs.overview && <Block n={no()} title="Development details"><Prose text={cs.overview} /></Block>}
        {gallery.length > 0 && <Block n={no()} title="Screenshots"><Gallery images={gallery} title={p.title} /></Block>}
        {p.video && <Block n={no()} title="Video"><VideoPlayer src={p.video} poster={p.videoPoster} title={`${p.title} walkthrough`} /></Block>}
        {cs.challenges && <Block n={no()} title="Challenges"><Prose text={cs.challenges} /></Block>}
        {cs.solutions && <Block n={no()} title="Solutions"><Prose text={cs.solutions} /></Block>}
        {cs.results && <Block n={no()} title="Results"><Prose text={cs.results} /></Block>}
        {p.github && (
          <Block n={no()} title="Repository">
            <p className="gh-meta mono"><span><Icon name="star" size={14} />{p.github.stars} stars</span><span><Icon name="fork" size={14} />{p.github.forks} forks</span>{p.github.languages?.length > 0 && <span>{p.github.languages.join(' · ')}</span>}</p>
          </Block>
        )}
        {!hasCase && !p.features?.length && !gallery.length && !p.technologies?.length && (
          <Reveal className="muted pp-empty">More details for this project are coming soon.</Reveal>
        )}
      </div>

      <Reveal as="section" className="pp-final">
        <h2>Interested in this kind of work?</h2>
        <div className="pp-cta">
          <Link to="/#contact" className="btn btn-solid">{site.settings.ctaContact || 'Contact Me'}<Icon name="arrow" /></Link>
          {next && next.slug !== p.slug && <Link to={`/projects/${next.slug}`} className="btn btn-ghost">Next: {next.title}<Icon name="arrow" /></Link>}
        </div>
      </Reveal>
    </main>
  );
}
