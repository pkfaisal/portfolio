import { useEffect, useState } from 'react';
import { Link } from '../lib/router.jsx';
import { useSite } from '../lib/site.jsx';
import { prefersReducedMotion, useCountUp, useInView } from '../lib/hooks.js';
import { Icon, Reveal, SectionHead } from './ui.jsx';
import { ProjectLinks } from './Projects.jsx';

// Two illustrative examples (not real data) that the diagram cycles through.
const SAMPLES = [
  { url: 'https://example.com/account', verdict: 'safe' },
  { url: 'http://secure-login.example.net/verify?id=', verdict: 'phishing' },
];
const STAGES = ['URL enters system', 'AI analysis', 'Threat detection', 'Result'];

function ScanDemo() {
  const [ref, inView] = useInView({ threshold: 0.3, once: false });
  const [step, setStep] = useState(0);
  const [sample, setSample] = useState(0);
  const still = prefersReducedMotion();

  useEffect(() => {
    if (!inView || still) return undefined;
    const t = setInterval(() => setStep((s) => (s + 1) % 6), 1100);
    return () => clearInterval(t);
  }, [inView, still]);
  useEffect(() => { if (step === 0 && inView && !still) setSample((n) => (n + 1) % SAMPLES.length); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const s = SAMPLES[sample];
  const at = still ? 4 : Math.min(step, 4);
  const done = at >= 4;
  return (
    <figure className="scan" ref={ref}>
      <div className={`scan-url mono ${at >= 0 ? 'on' : ''}`}><Icon name="link" size={16} /><span>{s.url}</span></div>
      <ol className="scan-flow" aria-label="Detection pipeline">
        {STAGES.map((n, i) => (
          <li key={n} className={`${at > i ? 'done' : ''} ${at === i + 1 || (i === 3 && done) ? 'now' : ''}`}>
            <span className="mono">{String(i + 1).padStart(2, '0')}</span>{n}
          </li>
        ))}
      </ol>
      <div className={`scan-result ${done ? `show ${s.verdict}` : ''}`} role="status" aria-live="polite">
        {done ? <><Icon name={s.verdict === 'safe' ? 'check' : 'alert'} />{s.verdict === 'safe' ? 'Safe' : 'Phishing'}</> : <span className="mono">Analysing…</span>}
      </div>
      <figcaption className="mono">Illustration of the detection flow with sample URLs. Not the live model.</figcaption>
    </figure>
  );
}

export default function Featured() {
  const { site } = useSite();
  const p = site.projects.find((x) => x.featured);
  const [ref, inView] = useInView({ threshold: 0.35 });
  const pct = parseFloat((p?.metric?.value || '').replace('%', ''));
  const num = useCountUp(Number.isFinite(pct) ? pct : 0, inView && Number.isFinite(pct));
  if (!p) return null;

  return (
    <section id="featured" className="section featured" aria-labelledby="featured-title">
      <SectionHead no="05" label="Featured project" />
      <div className="featured-grid">
        <div className="featured-copy">
          <Reveal className="meta mono">{[p.category, p.year].filter(Boolean).join(' · ')}</Reveal>
          <Reveal as="h2" id="featured-title" className="featured-title" delay={80}>{p.title}</Reveal>
          <Reveal as="p" className="lead" delay={140}>{p.summary}</Reveal>
          {p.metric && (
            <Reveal className="metric" delay={200}>
              <strong ref={ref} aria-label={p.metric.value}>{Number.isFinite(pct) ? `${num.toFixed(1)}%` : p.metric.value}</strong>
              <span className="mono">{p.metric.label}</span>
            </Reveal>
          )}
          {p.technologies.length > 0 && <Reveal className="tags" delay={240}>{p.technologies.map((t) => <span className="tag" key={t}>{t}</span>)}</Reveal>}
          <Reveal className="featured-cta" delay={280}>
            <Link to={`/projects/${p.slug}`} className="btn btn-solid">View case study<Icon name="arrow" /></Link>
            <ProjectLinks p={p} />
          </Reveal>
        </div>
        <Reveal className="featured-visual" delay={120}><ScanDemo /></Reveal>
      </div>
    </section>
  );
}
