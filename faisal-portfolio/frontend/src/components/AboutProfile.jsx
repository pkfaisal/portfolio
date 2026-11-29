import { useRef } from 'react';
import { findSocial, githubUrl, useSite } from '../lib/site.jsx';
import { downloadUrl, imgProps } from '../lib/img.js';
import { Icon, Reveal, SectionHead } from './ui.jsx';

export function About() {
  const { site } = useSite();
  const { profile } = site;
  const facts = [
    ['Name', profile.name],
    ['Role', profile.title],
    profile.secondaryTitle && ['Also', profile.secondaryTitle],
    ['Location', profile.location],
    ['Education', [profile.degree, profile.institution].filter(Boolean).join(', ')],
    profile.languages?.length && ['Languages', profile.languages.join(' · ')],
  ].filter((f) => f && f[1]);

  return (
    <section id="about" className="section about" aria-labelledby="about-title">
      <SectionHead no="02" label="Who is Faisal?" />
      <div className="about-grid">
        <Reveal as="h2" id="about-title" className="about-big">
          {(profile.aboutHeading || '').split(' ').map((w, i, a) => (
            <span key={i} className={i >= a.length - 2 ? 'serif-accent' : ''}>{w} </span>
          ))}
        </Reveal>
        <div className="about-text">
          <Reveal as="p" className="lead" delay={100}>{profile.aboutBio}</Reveal>
          {profile.developmentFocus && (
            <Reveal delay={180} className="focus">
              <h3 className="mono">Development focus</h3>
              <p>{profile.developmentFocus}</p>
            </Reveal>
          )}
          <Reveal as="dl" className="facts" delay={240}>
            {facts.map(([k, v]) => (<div key={k}><dt className="mono">{k}</dt><dd>{v}</dd></div>))}
          </Reveal>
          {profile.interests?.length > 0 && (
            <Reveal delay={300} className="tags" aria-label="Technical interests">
              {profile.interests.map((t, i) => <span key={t} className="tag" style={{ '--i': i }}>{t}</span>)}
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}

/** Premium profile card with a gentle pointer tilt (hover devices only). */
function ProfileCard() {
  const { site } = useSite();
  const { profile, resume } = site;
  const ref = useRef(null);
  const gh = githubUrl(site);
  const li = findSocial(site, 'linkedin');
  const initials = (profile.name || '').split(' ').map((w) => w[0]).join('').slice(0, 2);

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current; const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  };
  const reset = () => { const el = ref.current; ['--rx', '--ry'].forEach((p) => el.style.setProperty(p, '0deg')); };

  return (
    <Reveal className="pcard-wrap">
      <article className="pcard" ref={ref} onPointerMove={onMove} onPointerLeave={reset} aria-label="Profile card">
        <div className="pcard-top">
          <div className="avatar">
            {profile.profileImage ? <img {...imgProps(profile.profileImage, '160px', [160, 320, 480])} alt={`Portrait of ${profile.name}`} width="96" height="96" loading="lazy" decoding="async" /> : <span aria-hidden="true">{initials}</span>}
          </div>
          <span className="status mono"><i aria-hidden="true" />Open to opportunities</span>
        </div>
        <h3>{profile.name}</h3>
        <p className="pcard-role">{profile.title}</p>
        <ul className="pcard-meta">
          {profile.location && <li><Icon name="pin" size={16} />{profile.location}</li>}
          {profile.degree && <li><Icon name="file" size={16} />{profile.degree}<br /><small>{profile.institution}</small></li>}
        </ul>
        <div className="pcard-actions">
          {profile.email && <a className="btn btn-solid btn-sm" href={`mailto:${profile.email}`}><Icon name="mail" size={16} />Email</a>}
          {gh && <a className="btn btn-ghost btn-sm" href={gh} target="_blank" rel="noopener noreferrer"><Icon name="github" size={16} />GitHub</a>}
          {li && <a className="btn btn-ghost btn-sm" href={li.url} target="_blank" rel="noopener noreferrer"><Icon name="linkedin" size={16} />LinkedIn</a>}
          {resume?.url && <a className="btn btn-ghost btn-sm" href={downloadUrl(resume.url)} download target="_blank" rel="noopener noreferrer"><Icon name="download" size={16} />Download CV</a>}
        </div>
      </article>
    </Reveal>
  );
}

/** "Professional Journey" - the story told only with what is in the CV (no invented employment). */
export function Profile() {
  const { site } = useSite();
  const { profile, education, projects, certifications } = site;
  const intern = certifications.find((c) => c.kind === 'internship');
  const cert = certifications.find((c) => c.kind === 'certificate');
  const bs = education[0];
  const stages = [
    bs && { k: 'Education', t: `${bs.degree}, ${bs.institution}`, d: [bs.startDate, bs.endDate].filter(Boolean).join(' – ') },
    { k: 'Learning', t: 'Quick learner, continuously improving technical abilities', d: 'Problem solving · modern frontend tooling' },
    intern && { k: 'Internship', t: intern.title, d: intern.organization },
    projects.length > 0 && { k: 'Projects', t: `${projects.length} projects built`, d: 'AI / cybersecurity and web applications' },
    cert && { k: 'Certification', t: cert.title.replace(/^Certificate of Participation:\s*/, 'Participation: '), d: cert.date },
    { k: 'Development', t: 'Responsive websites and practical web applications', d: 'E-commerce and management systems' },
  ].filter(Boolean);

  return (
    <section id="profile" className="section profile" aria-labelledby="profile-title">
      <SectionHead no="03" label="Professional profile" title={<span id="profile-title">Who I am, in one paragraph.</span>} />
      <div className="profile-grid">
        <ProfileCard />
        <div className="profile-story">
          <Reveal as="blockquote" className="quote" delay={60}>{profile.shortBio}</Reveal>
          <Reveal as="h3" className="mono journey-h" delay={100}>Professional journey</Reveal>
          <ol className="journey">
            {stages.map((s, i) => (
              <Reveal as="li" key={s.k} delay={i * 70}>
                <span className="mono j-no">{String(i + 1).padStart(2, '0')}</span>
                <div><span className="j-k mono">{s.k}</span><strong>{s.t}</strong>{s.d && <small>{s.d}</small>}</div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
