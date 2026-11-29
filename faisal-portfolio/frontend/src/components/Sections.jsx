import { useMemo, useState } from 'react';
import { Link } from '../lib/router.jsx';
import { findSocial, githubUrl, useSite } from '../lib/site.jsx';
import { downloadUrl, safeHref } from '../lib/img.js';
import { useElementProgress } from '../lib/hooks.js';
import { assetUrl, publicApi } from '../lib/api.js';
import { Icon, Reveal, SectionHead } from './ui.jsx';
import { hasGithubSection } from './Nav.jsx';

/* ------------------------------ Education ------------------------------ */
export function Education() {
  const { site } = useSite();
  const [ref, p] = useElementProgress();
  if (!site.education.length) return null;
  return (
    <section id="education" className="section education" aria-labelledby="edu-title">
      <SectionHead no="07" label="Education" title={<span id="edu-title">Where I studied.</span>} />
      <ol className="timeline" ref={ref} style={{ '--p': p }}>
        <span className="tl-line" aria-hidden="true"><i /></span>
        {site.education.map((e, i) => (
          <Reveal as="li" key={e.id || e.degree} delay={i * 100}>
            <span className="tl-dot" aria-hidden="true" />
            <div className="tl-card">
              <p className="mono tl-date">{[e.startDate, e.endDate].filter(Boolean).join(' – ')}</p>
              <h3>{e.degree}</h3>
              <p className="tl-inst">{e.institution}</p>
              <dl className="tl-stats">
                {e.cgpa && <div><dt className="mono">CGPA</dt><dd>{e.cgpa}</dd></div>}
                {e.marks && <div><dt className="mono">Marks</dt><dd>{e.marks}</dd></div>}
                {e.percentage && <div><dt className="mono">Percentage</dt><dd>{e.percentage}</dd></div>}
              </dl>
              {e.description && <p className="muted">{e.description}</p>}
              {e.coursework?.length > 0 && (<><p className="mono tl-sub">Core coursework</p><div className="tags">{e.coursework.map((c) => <span className="tag" key={c}>{c}</span>)}</div></>)}
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

/* --------------------------- Certifications ---------------------------- */
export function Certifications() {
  const { site } = useSite();
  const langs = site.profile.languages || [];
  if (!site.certifications.length && !langs.length) return null;
  const label = { certificate: 'Certificate', internship: 'Internship', achievement: 'Achievement' };
  return (
    <section id="certifications" className="section certs" aria-labelledby="cert-title">
      <SectionHead no="08" label="Certifications" title={<span id="cert-title">Certificates &amp; internship.</span>} />
      <div className="cert-grid">
        {site.certifications.map((c, i) => (
          <Reveal as="article" key={c.id || c.title} className="cert" delay={i * 100}>
            <span className="cert-kind mono">{label[c.kind] || 'Certificate'}</span>
            <h3>{c.title}</h3>
            {c.organization && <p className="cert-org">{c.organization}</p>}
            {c.description && <p className="muted">{c.description}</p>}
            <div className="cert-foot">
              {c.date && <span className="mono">{c.date}</span>}
              {c.file && <a href={safeHref(assetUrl(c.file))} target="_blank" rel="noopener noreferrer" className="link">View file<Icon name="external" size={14} /></a>}
              {c.verificationUrl && <a href={safeHref(c.verificationUrl)} target="_blank" rel="noopener noreferrer" className="link">Verify<Icon name="external" size={14} /></a>}
            </div>
          </Reveal>
        ))}
        {langs.length > 0 && (
          <Reveal as="article" className="cert langs" delay={200}>
            <span className="cert-kind mono">Languages</span>
            <ul>{langs.map((l) => <li key={l}>{l}</li>)}</ul>
          </Reveal>
        )}
      </div>
    </section>
  );
}

/* ------------------------------- GitHub -------------------------------- */
export function GitHub() {
  const { site } = useSite();
  const gh = site.github || {};
  const repos = useMemo(() => site.projects.filter((p) => p.github), [site.projects]);
  if (!hasGithubSection(site)) return null;
  const url = githubUrl(site);
  const fmt = (d) => (d ? new Date(d).toLocaleDateString('en', { month: 'short', year: 'numeric' }) : '');
  return (
    <section id="github" className="section github" aria-labelledby="gh-title">
      <SectionHead no="09" label="GitHub" title={<span id="gh-title">Real development activity.</span>} />
      <Reveal className="gh-head" delay={80}>
        {gh.username && <div><span className="mono">Username</span><strong>@{gh.username}</strong></div>}
        {gh.publicRepoCount > 0 && <div><span className="mono">Public repositories</span><strong>{gh.publicRepoCount}</strong></div>}
        <div><span className="mono">Selected projects</span><strong>{repos.length}</strong></div>
        {url && <a className="btn btn-solid" href={url} target="_blank" rel="noopener noreferrer"><Icon name="github" />View profile</a>}
      </Reveal>
      <div className="repo-grid">
        {repos.map((p, i) => (
          <Reveal as="article" key={p.slug} className="repo" delay={i * 70}>
            <h3><Link to={`/projects/${p.slug}`}>{p.github.name || p.title}</Link></h3>
            <p className="muted">{p.summary || 'No description provided.'}</p>
            <p className="gh-meta mono">
              {p.github.language && <span><i className="lang-dot" aria-hidden="true" />{p.github.language}</span>}
              <span><Icon name="star" size={14} />{p.github.stars}</span>
              <span><Icon name="fork" size={14} />{p.github.forks}</span>
              {p.github.updatedAt && <span>Updated {fmt(p.github.updatedAt)}</span>}
            </p>
            {p.github.topics?.length > 0 && <div className="tags">{p.github.topics.slice(0, 5).map((t) => <span className="tag" key={t}>{t}</span>)}</div>}
            <div className="repo-links">
              {p.githubUrl && <a className="link" href={safeHref(p.githubUrl)} target="_blank" rel="noopener noreferrer"><Icon name="github" size={15} />Repository</a>}
              {p.liveUrl && <a className="link" href={safeHref(p.liveUrl)} target="_blank" rel="noopener noreferrer"><Icon name="external" size={15} />Live</a>}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------- Resume -------------------------------- */
export function Resume() {
  const { site } = useSite();
  const { profile, resume, education, skills, certifications } = site;
  const [viewer, setViewer] = useState(false);
  const bySkill = (lvl) => skills.filter((s) => s.level === lvl).map((s) => s.name).join(', ');
  return (
    <section id="resume" className="section resume" aria-labelledby="resume-title">
      <SectionHead no="10" label="Resume" title={<span id="resume-title">Resume at a glance.</span>} />
      <div className="resume-grid">
        <Reveal as="article" className="resume-sheet" delay={60}>
          <header><h3>{profile.name}</h3><p>{profile.title}{profile.location ? ` · ${profile.location}` : ''}</p></header>
          <h4 className="mono">Education</h4>
          <ul>{education.map((e) => <li key={e.id || e.degree}><strong>{e.degree}</strong>, {e.institution}<span className="mono">{[e.startDate, e.endDate].filter(Boolean).join(' – ')}{e.cgpa ? ` · CGPA ${e.cgpa}` : ''}{e.percentage ? ` · ${e.percentage}` : ''}</span></li>)}</ul>
          <h4 className="mono">Skills</h4>
          <ul className="compact">
            {['Primary', 'Working Knowledge', 'Basic Knowledge'].map((l) => bySkill(l) && <li key={l}><strong>{l}:</strong> {bySkill(l)}</li>)}
          </ul>
          {certifications.length > 0 && (<><h4 className="mono">Certification &amp; internship</h4><ul>{certifications.map((c) => <li key={c.id || c.title}>{c.title}<span className="mono">{c.date}</span></li>)}</ul></>)}
        </Reveal>
        <Reveal className="resume-actions" delay={160}>
          {resume?.url ? (
            <>
              <p className="lead">The full CV is a PDF you can read here or keep.</p>
              <button className="btn btn-solid" onClick={() => setViewer(true)}><Icon name="file" />View Resume</button>
              <a className="btn btn-ghost" href={downloadUrl(resume.url)} download target="_blank" rel="noopener noreferrer"><Icon name="download" />Download CV</a>
              <a className="btn btn-ghost" href={safeHref(assetUrl(resume.url))} target="_blank" rel="noopener noreferrer"><Icon name="external" />Open PDF</a>
            </>
          ) : (
            <>
              <p className="lead">Want the full CV? Ask and I will send it.</p>
              <a className="btn btn-solid" href={`mailto:${profile.email}?subject=CV%20request`}><Icon name="mail" />Request CV</a>
            </>
          )}
        </Reveal>
      </div>
      {viewer && resume?.url && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Resume viewer" onKeyDown={(e) => e.key === 'Escape' && setViewer(false)}>
          <div className="modal-bar"><span className="mono">{resume.label || 'Resume'}</span><button className="icon-btn" autoFocus onClick={() => setViewer(false)} aria-label="Close resume viewer"><Icon name="close" /></button></div>
          <iframe title="Resume PDF" src={safeHref(assetUrl(resume.url))} />
        </div>
      )}
    </section>
  );
}

/* ------------------------------- Contact ------------------------------- */
const EMPTY = { name: '', email: '', subject: '', message: '', website: '' };
function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'Please enter a valid email address.';
  if (v.subject.trim().length < 3) e.subject = 'Please add a subject.';
  if (v.message.trim().length < 10) e.message = 'Please write at least a short message (10+ characters).';
  return e;
}

export function Contact() {
  const { site } = useSite();
  const { profile, settings } = site;
  const [v, setV] = useState(EMPTY);
  const [err, setErr] = useState({});
  const [state, setState] = useState({ s: 'idle', m: '' });
  const set = (k) => (e) => { setV({ ...v, [k]: e.target.value }); if (err[k]) setErr({ ...err, [k]: undefined }); };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(v);
    setErr(found);
    if (Object.keys(found).length) { document.querySelector('.contact-form [aria-invalid="true"]')?.focus(); return; }
    setState({ s: 'sending', m: '' });
    try {
      await publicApi.contact({ name: v.name.trim(), email: v.email.trim(), subject: v.subject.trim(), message: v.message.trim(), website: v.website });
      setV(EMPTY);
      setState({ s: 'ok', m: 'Thank you. Your message has been sent and I will reply by email.' });
    } catch (ex) {
      if (ex.errors) setErr(Object.fromEntries(Object.entries(ex.errors).map(([k, a]) => [k, a[0]])));
      setState({ s: 'error', m: ex.message || 'Something went wrong. Please try again, or email me directly.' });
    }
  };

  const socials = (site.socials || []).filter((s) => s.platform !== 'email' && s.url);
  const gh = githubUrl(site);
  const li = findSocial(site, 'linkedin');
  const field = (k, label, props = {}) => (
    <div className="field" style={{ '--i': props.i }}>
      <label htmlFor={`c-${k}`}>{label}</label>
      {props.area
        ? <textarea id={`c-${k}`} rows="5" value={v[k]} onChange={set(k)} aria-invalid={!!err[k]} aria-describedby={err[k] ? `e-${k}` : undefined} maxLength={5000} required />
        : <input id={`c-${k}`} type={props.type || 'text'} value={v[k]} onChange={set(k)} autoComplete={props.ac} aria-invalid={!!err[k]} aria-describedby={err[k] ? `e-${k}` : undefined} maxLength={200} required />}
      {err[k] && <p className="err" id={`e-${k}`} role="alert">{err[k]}</p>}
    </div>
  );

  return (
    <section id="contact" className="section contact" aria-labelledby="contact-title">
      <Reveal className="contact-bg" aria-hidden="true" />
      <SectionHead no="11" label="Contact" />
      <Reveal as="h2" id="contact-title" className="contact-title">{settings.contactHeading || "Let's Build Something Useful."}</Reveal>
      <div className="contact-grid">
        <Reveal className="contact-info" delay={100}>
          <ul>
            {profile.email && <li><Icon name="mail" /><div><span className="mono">Email</span><a href={`mailto:${profile.email}`}>{profile.email}</a></div></li>}
            {profile.phone && <li><Icon name="phone" /><div><span className="mono">Phone</span><a href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`}>{profile.phone}</a></div></li>}
            {profile.location && <li><Icon name="pin" /><div><span className="mono">Location</span><span>{profile.location}</span></div></li>}
          </ul>
          <div className="contact-social">
            {gh && <a href={gh} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Icon name="github" /></a>}
            {li && <a href={li.url} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Icon name="linkedin" /></a>}
            {socials.filter((s) => !['github', 'linkedin'].includes(s.platform)).map((s) => (
              <a key={s.platform + s.url} href={safeHref(s.url)} target="_blank" rel="noopener noreferrer" aria-label={s.label || s.platform}><Icon name={['facebook', 'instagram', 'youtube'].includes(s.platform) ? s.platform : 'link'} /></a>
            ))}
          </div>
          {/* very small (wearable) screens: a one-tap alternative instead of the full form */}
          <div className="contact-simple">
            {profile.email && <a className="btn btn-solid" href={`mailto:${profile.email}`}><Icon name="mail" />Email me</a>}
            {profile.phone && <a className="btn btn-ghost" href={`tel:${profile.phone.replace(/[^+\d]/g, '')}`}><Icon name="phone" />Call</a>}
          </div>
        </Reveal>

        <Reveal as="form" className="contact-form" onSubmit={submit} noValidate delay={160} aria-label="Contact form">
          {field('name', 'Name', { ac: 'name', i: 0 })}
          {field('email', 'Email', { type: 'email', ac: 'email', i: 1 })}
          {field('subject', 'Subject', { i: 2 })}
          {field('message', 'Message', { area: true, i: 3 })}
          <div className="hp" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} /></label></div>
          <button className="btn btn-solid" type="submit" disabled={state.s === 'sending'}>{state.s === 'sending' ? 'Sending…' : 'Send Message'}<Icon name="arrow" /></button>
          <p className={`form-msg ${state.s}`} role="status" aria-live="polite">{state.m}</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------- Footer -------------------------------- */
export function Footer() {
  const { site } = useSite();
  const { profile, settings } = site;
  const gh = githubUrl(site);
  const li = findSocial(site, 'linkedin');
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div><strong className="footer-name">{(profile.name || '').toUpperCase()}</strong><p>Frontend Developer | Web Developer</p></div>
        <nav aria-label="Quick links">
          <h2 className="mono">Quick links</h2>
          {gh && <a href={gh} target="_blank" rel="noopener noreferrer">GitHub</a>}
          {li && <a href={li.url} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
          {profile.email && <a href={`mailto:${profile.email}`}>Email</a>}
          <Link to="/admin/login">Admin login</Link>
        </nav>
        <p className="footer-copy">© {new Date().getFullYear()} {profile.name}. {settings.footerText || 'Built with passion for the web.'}</p>
      </div>
    </footer>
  );
}
