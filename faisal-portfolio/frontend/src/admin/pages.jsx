import { useCallback, useEffect, useState } from 'react';
import { admin, auth, getToken, setToken } from './api.js';
import { FormFields, Modal, flatErrors, useToast, UploadButton } from './ui.jsx';
import ResourceManager, { pick } from './ResourceManager.jsx';
import { Link } from '../lib/router.jsx';
import { assetUrl } from '../lib/api.js';
import { Icon } from '../components/ui.jsx';

const fmtDate = (d) => (d ? new Date(d).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const Badge = ({ tone = '', children }) => <span className={`a-badge ${tone}`}>{children}</span>;

/* ------------------------------ Dashboard ------------------------------ */
export function Dashboard() {
  const [s, setS] = useState(null);
  const { toast } = useToast();
  useEffect(() => { admin.get('/stats').then(setS).catch((e) => toast(e.message, 'error')); }, [toast]);
  const cards = s && [
    ['Projects', s.projects, `${s.published} published · ${s.featured} featured`, '/admin/projects'],
    ['Unread messages', s.unread, `${s.messages} total`, '/admin/messages'],
    ['Skills', s.skills, 'technologies listed', '/admin/skills'],
    ['Education', s.education, 'entries', '/admin/education'],
    ['Certifications', s.certifications, 'entries', '/admin/certifications'],
  ];
  return (
    <div className="a-page">
      <div className="a-page-head"><div><h1>Dashboard</h1><p className="a-sub">Everything on the public site is edited from here. Changes appear without touching code.</p></div><a className="a-btn" href="/" target="_blank" rel="noopener noreferrer"><Icon name="external" size={16} />View site</a></div>
      {!s ? <p className="a-sub" role="status">Loading…</p> : (
        <>
          <div className="a-cards">{cards.map(([k, v, sub, to]) => <Link key={k} to={to} className="a-card stat"><span>{k}</span><strong>{v}</strong><small>{sub}</small></Link>)}</div>
          <div className="a-cards two">
            <div className="a-card"><h2>Resume</h2><p>{s.activeResume ? <>Active CV: <b>{s.activeResume}</b></> : 'No CV uploaded yet. The public Download CV buttons stay hidden until you upload one.'}</p><Link className="a-btn" to="/admin/resume">Manage CV</Link></div>
            <div className="a-card"><h2>GitHub</h2><p>{s.github ? <>Connected as <b>@{s.github}</b>{s.lastSyncAt ? ` · last sync ${fmtDate(s.lastSyncAt)}` : ' · not synced yet'}</> : 'Not connected. Add your GitHub username to import public repositories.'}</p><Link className="a-btn" to="/admin/github">{s.github ? 'Manage GitHub' : 'Connect GitHub'}</Link></div>
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------- singleton form pages ------------------------- */
function SingletonPage({ title, intro, endpoint, groups, normalize }) {
  const { toast } = useToast();
  const [v, setV] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { admin.get(endpoint).then((d) => setV(normalize ? normalize(d) : d)).catch((e) => toast(e.message, 'error')); }, [endpoint, toast, normalize]);
  if (!v) return <div className="a-page"><p className="a-sub" role="status">Loading…</p></div>;
  const save = async (e) => {
    e.preventDefault(); setSaving(true); setErrors({});
    try {
      const all = groups.flatMap((g) => g.fields);
      const saved = await admin.put(endpoint, pick(v, all));
      setV(normalize ? normalize(saved) : saved); toast('Saved');
    } catch (ex) { setErrors(flatErrors(ex)); toast(ex.message, 'error'); } finally { setSaving(false); }
  };
  return (
    <form className="a-page" onSubmit={save} noValidate>
      <div className="a-page-head"><div><h1>{title}</h1>{intro && <p className="a-sub">{intro}</p>}</div><button className="a-btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div>
      {groups.map((g) => (<section className="a-card" key={g.title}><h2>{g.title}</h2><FormFields fields={g.fields} value={v} onChange={setV} errors={errors} /></section>))}
    </form>
  );
}

const T = (name, label, extra = {}) => ({ name, label, ...extra });
export const Profile = () => (
  <SingletonPage title="Profile" intro="Your name, hero text, about section and contact details." endpoint="/profile" groups={[
    { title: 'Identity', fields: [T('name', 'Full name', { required: true }), T('title', 'Professional title'), T('secondaryTitle', 'Secondary positioning'), T('roles', 'Hero roles', { type: 'list', placeholder: 'e.g. React Developer' }), T('profileImage', 'Profile photo', { type: 'image' }), T('tagline', 'Hero statement', { type: 'textarea', rows: 2 })] },
    { title: 'Bio & About', fields: [T('shortBio', 'Short bio (Professional Profile)', { type: 'textarea', rows: 5 }), T('aboutHeading', 'About headline'), T('aboutBio', 'About biography', { type: 'textarea', rows: 5 }), T('developmentFocus', 'Development focus', { type: 'textarea', rows: 3 }), T('interests', 'Technical interests', { type: 'list' }), T('languages', 'Languages', { type: 'list', help: 'Shown as a simple list - no proficiency percentages.' })] },
    { title: 'Education summary (profile card)', fields: [T('degree', 'Degree'), T('institution', 'Institution')] },
    { title: 'Contact', fields: [T('email', 'Public email', { type: 'email' }), T('phone', 'Phone'), T('showPhone', 'Show phone publicly', { type: 'checkbox', checkLabel: 'Show my phone number on the public site' }), T('location', 'Location')] },
  ]} />
);

const SETTINGS_FLAT = (d) => ({ ...d, seo: { keywords: [], ogImage: '', canonicalUrl: '', ...(d.seo || {}) } });
export const Settings = () => (
  <SingletonPage title="Website Settings" intro="Title, appearance, hero buttons and footer." endpoint="/settings" normalize={SETTINGS_FLAT} groups={[
    { title: 'Brand', fields: [T('title', 'Website title'), T('logo', 'Logo / profile image', { type: 'image' }), T('favicon', 'Favicon', { type: 'image', help: 'Use a PNG or WebP.' }), T('accent', 'Primary accent colour', { type: 'color', help: 'One accent colour is used sparingly across the site.' }), T('defaultTheme', 'Default theme', { type: 'select', options: [{ value: 'system', label: 'Follow visitor device' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }] })] },
    { title: 'Hero & buttons', fields: [T('heroEyebrow', 'Hero eyebrow text'), T('ctaPrimary', 'Primary button label'), T('ctaSecondary', 'CV button label'), T('ctaContact', 'Contact button label'), T('contactHeading', 'Contact heading')] },
    { title: 'Footer & analytics', fields: [T('footerText', 'Footer text'), T('gaId', 'Google Analytics ID', { placeholder: 'G-XXXXXXXXXX', help: 'Optional. Leave empty to disable analytics.' })] },
  ]} />
);
export const Seo = () => (
  <SingletonPage title="SEO Settings" intro="How the site appears in search results and when shared." endpoint="/settings" normalize={SETTINGS_FLAT} groups={[
    { title: 'Search & sharing', fields: [T('title', 'Page title', { help: 'Recommended: under 60 characters.' }), T('metaDescription', 'Meta description', { type: 'textarea', rows: 3, help: 'Recommended: 120-160 characters, based on your real profile.' }), T('seo.keywords', 'Keywords', { type: 'list' }), T('seo.ogImage', 'Social share image', { type: 'image', help: 'Recommended 1200×630.' }), T('seo.canonicalUrl', 'Canonical URL', { type: 'url', placeholder: 'https://your-domain.com' })] },
  ]} />
);

/* ------------------------------- Projects ------------------------------- */
const PROJECT_FIELDS = [
  T('title', 'Title', { required: true }), T('category', 'Category', { placeholder: 'e.g. Web Development' }), T('year', 'Year', { placeholder: '2025' }),
  T('visibility', 'Visibility', { type: 'select', options: [{ value: 'public', label: 'Public' }, { value: 'hidden', label: 'Hidden' }] }),
  T('featured', 'Featured', { type: 'checkbox', checkLabel: 'Feature this project (large section on the home page)' }),
  T('summary', 'Short description', { type: 'textarea', rows: 3 }),
  T('technologies', 'Technologies', { type: 'list', placeholder: 'e.g. React.js' }),
  T('features', 'Features', { type: 'list', multiline: true, placeholder: 'Add a feature and press Enter' }),
  T('githubUrl', 'GitHub repository URL', { type: 'url', placeholder: 'https://github.com/…' }), T('liveUrl', 'Live demo URL', { type: 'url', placeholder: 'https://…' }),
  T('mainImage', 'Main image', { type: 'image' }), T('screenshots', 'Screenshots', { type: 'images' }), T('relatedImages', 'Related images', { type: 'images' }),
  T('video', 'Video (MP4 / WebM)', { type: 'video' }), T('videoPoster', 'Video poster image', { type: 'image' }),
  T('metric.value', 'Highlight metric', { placeholder: 'e.g. 98.8%' }), T('metric.label', 'Metric label', { placeholder: 'e.g. Classification accuracy' }),
  T('caseStudy.overview', 'Case study: development details', { type: 'textarea', rows: 5 }),
  T('caseStudy.challenges', 'Case study: challenges', { type: 'textarea', rows: 4, help: 'Leave empty to hide this section.' }),
  T('caseStudy.solutions', 'Case study: solutions', { type: 'textarea', rows: 4 }), T('caseStudy.results', 'Case study: results', { type: 'textarea', rows: 4 }),
];

/** Paste a GitHub repo URL -> fills title, description, technologies, live URL. Only empty fields are filled unless confirmed. */
function GithubLookup({ edit, setEdit }) {
  const { toast } = useToast();
  const [url, setUrl] = useState(edit.githubUrl || '');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const r = await admin.post('/github/lookup', { url });
      setEdit((e) => ({ ...e, githubUrl: r.githubUrl, title: e.title || r.title, summary: e.summary || r.summary, liveUrl: e.liveUrl || r.liveUrl, year: e.year || r.year, technologies: e.technologies?.length ? e.technologies : r.technologies }));
      toast(`Imported from GitHub (★ ${r.stars}). Empty fields were filled.`);
    } catch (ex) { toast(ex.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div className="a-card gh-lookup">
      <label htmlFor="gh-url"><b>Embed from GitHub</b></label>
      <div className="a-row grow"><input id="gh-url" className="a-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/your-username/your-repo" /><button type="button" className="a-btn" disabled={busy || !url} onClick={go}><Icon name="github" size={16} />{busy ? 'Fetching…' : 'Import from GitHub'}</button></div>
      <p className="a-help">Fills the GitHub link, title, description, technologies and live URL from the public repository. Anything you already typed is kept.</p>
    </div>
  );
}

export function Projects() {
  const { toast, confirm } = useToast();
  const flag = async (it, patch, reload) => { try { await admin.patch(`/projects/${it._id}/flags`, patch); reload(); } catch (e) { toast(e.message, 'error'); } };
  const reset = async (it, reload) => {
    if (!(await confirm('Replace your custom edits with the current GitHub data? Title, description, technologies and links will be overwritten.', { okLabel: 'Overwrite', danger: true }))) return;
    try { await admin.post(`/projects/${it._id}/reset-from-github`, { confirm: true }); toast('Reset from GitHub'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <ResourceManager
      title="Projects" noun="project" endpoint="/projects" fields={PROJECT_FIELDS} wideForm formExtra={(edit, setEdit) => <GithubLookup key={edit._id || 'new'} edit={edit} setEdit={setEdit} />}
      intro="Add, edit, publish, feature and reorder. GitHub projects keep their repository data and show a “GitHub” badge."
      empty="No projects yet." beforeSave={(p) => ({ ...p, metric: p.metric || {}, caseStudy: p.caseStudy || {} })}
      columns={[
        { key: 'title', label: 'Project', render: (p) => <div><b>{p.title}</b><div className="a-sub">{[p.category, p.year].filter(Boolean).join(' · ')}</div></div> },
        { key: 'visibility', label: 'Status', render: (p) => <div className="a-row tight"><Badge tone={p.visibility === 'public' ? 'green' : ''}>{p.visibility === 'public' ? 'Public' : 'Hidden'}</Badge>{p.featured && <Badge tone="accent">Featured</Badge>}{p.source === 'github' && <Badge>GitHub</Badge>}</div> },
      ]}
      extraActions={(it, reload) => (
        <>
          <button className="a-btn sm" onClick={() => flag(it, { visibility: it.visibility === 'public' ? 'hidden' : 'public' }, reload)}>{it.visibility === 'public' ? 'Unpublish' : 'Publish'}</button>
          <button className="a-btn sm" onClick={() => flag(it, { featured: !it.featured }, reload)}>{it.featured ? 'Unfeature' : 'Feature'}</button>
          {it.source === 'github' && it.customizedFields?.length > 0 && <button className="a-btn sm ghost" title={`Customised: ${it.customizedFields.join(', ')}`} onClick={() => reset(it, reload)}>Reset to GitHub</button>}
        </>
      )}
    />
  );
}

/* -------------------- Education / Skills / Certs / Social -------------------- */
export const Education = () => (
  <ResourceManager title="Education" noun="entry" endpoint="/education" intro="Shown as an animated timeline. Fill only the fields that apply." wideForm
    fields={[T('degree', 'Degree', { required: true }), T('institution', 'Institution', { required: true }), T('startDate', 'Start date', { placeholder: 'Oct 2021' }), T('endDate', 'End date', { placeholder: 'Sep 2025' }), T('cgpa', 'CGPA', { placeholder: '3.13 / 4.00' }), T('marks', 'Marks', { placeholder: '923 / 1100' }), T('percentage', 'Percentage', { placeholder: '83%' }), T('coursework', 'Core coursework', { type: 'list' }), T('description', 'Description', { type: 'textarea' })]}
    columns={[{ key: 'degree', label: 'Degree', render: (e) => <div><b>{e.degree}</b><div className="a-sub">{e.institution}</div></div> }, { key: 'startDate', label: 'Dates', render: (e) => [e.startDate, e.endDate].filter(Boolean).join(' – ') }]} />
);

const CATS = ['Frontend', 'Backend', 'Database', 'Tools', 'Other'];
const LEVELS = ['Primary', 'Working Knowledge', 'Basic Knowledge'];
export const Skills = () => (
  <ResourceManager title="Skills" noun="skill" endpoint="/skills" intro="Levels are honest labels, never percentages."
    fields={[T('name', 'Technology', { required: true }), T('category', 'Category', { type: 'select', options: CATS }), T('level', 'Level', { type: 'select', options: LEVELS }), T('icon', 'Icon key', { help: 'Optional short key, e.g. react.' }), T('description', 'Description', { type: 'textarea', rows: 2, help: 'Shown when a visitor selects the skill.' })]}
    columns={[{ key: 'name', label: 'Technology', render: (s) => <b>{s.name}</b> }, { key: 'category', label: 'Category' }, { key: 'level', label: 'Level' }]} />
);

export const Certifications = () => (
  <ResourceManager title="Certifications" noun="certification" endpoint="/certifications" intro="Certificates, internships and achievements." wideForm
    fields={[T('kind', 'Type', { type: 'select', options: [{ value: 'certificate', label: 'Certificate' }, { value: 'internship', label: 'Internship' }, { value: 'achievement', label: 'Achievement' }] }), T('title', 'Title', { required: true }), T('organization', 'Organization'), T('date', 'Date', { placeholder: 'Jan 2025' }), T('description', 'Description', { type: 'textarea', rows: 3 }), T('file', 'Certificate image / PDF', { type: 'pdf' }), T('verificationUrl', 'Verification URL', { type: 'url' })]}
    columns={[{ key: 'title', label: 'Title', render: (c) => <div><b>{c.title}</b><div className="a-sub">{c.organization}</div></div> }, { key: 'kind', label: 'Type' }, { key: 'date', label: 'Date' }]} />
);

export const SocialLinks = () => (
  <ResourceManager title="Social Links" noun="link" endpoint="/social-links" intro="Only enabled links with a URL appear publicly. GitHub and LinkedIn buttons stay hidden until you add them."
    fields={[T('platform', 'Platform', { type: 'select', options: ['github', 'linkedin', 'facebook', 'instagram', 'youtube', 'email', 'other'] }), T('label', 'Label'), T('url', 'URL', { required: true, placeholder: 'https://… or mailto:you@example.com' }), T('enabled', 'Visible', { type: 'checkbox', checkLabel: 'Show on the public site', default: true })]}
    columns={[{ key: 'platform', label: 'Platform', render: (l) => <b>{l.platform}</b> }, { key: 'url', label: 'URL' }, { key: 'enabled', label: 'Visible', render: (l) => <Badge tone={l.enabled ? 'green' : ''}>{l.enabled ? 'Yes' : 'No'}</Badge> }]} />
);

/* -------------------------------- GitHub -------------------------------- */
export function GitHub() {
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [user, setUser] = useState('');
  const [busy, setBusy] = useState('');
  const [filter, setFilter] = useState('candidate');
  const load = useCallback(() => admin.get('/github').then((d) => { setData(d); setUser(d.settings.username || ''); }).catch((e) => toast(e.message, 'error')), [toast]);
  useEffect(() => { load(); }, [load]);

  const run = async (key, fn, ok) => { setBusy(key); try { const r = await fn(); if (ok) toast(typeof ok === 'function' ? ok(r) : ok); await load(); } catch (e) { toast(e.message, 'error'); } finally { setBusy(''); } };
  const act = (r, action) => run(r._id + action, () => admin.post(`/github/repos/${r._id}/action`, { action }), 'Updated');

  if (!data) return <div className="a-page"><p className="a-sub" role="status">Loading…</p></div>;
  const { settings, repos } = data;
  const counts = { candidate: 0, imported: 0, ignored: 0 }; repos.forEach((r) => { counts[r.importState] += 1; });
  const shown = repos.filter((r) => r.importState === filter);
  return (
    <div className="a-page">
      <div className="a-page-head"><div><h1>GitHub</h1><p className="a-sub">Connect your public repositories. Nothing appears on the site until you import it. Private repositories are never read.</p></div></div>
      <section className="a-card">
        <h2>Connection</h2>
        <form className="a-row grow" onSubmit={(e) => { e.preventDefault(); run('save', () => admin.put('/github/settings', { username: user.trim() }), 'GitHub account verified and saved'); }}>
          <div className="a-field"><label htmlFor="gh-user">GitHub username</label><input id="gh-user" className="a-input" value={user} onChange={(e) => setUser(e.target.value)} placeholder="your-username" autoComplete="off" /></div>
          <button className="a-btn primary" disabled={busy === 'save'}>{busy === 'save' ? 'Checking…' : 'Save'}</button>
          <button type="button" className="a-btn" disabled={!settings.username || busy === 'sync'} onClick={() => run('sync', () => admin.post('/github/sync'), (r) => `Sync complete: ${r.added} new, ${r.updated} updated`)}><Icon name="github" size={16} />{busy === 'sync' ? 'Syncing…' : 'Sync GitHub'}</button>
        </form>
        {settings.username && <p className="a-sub">Profile: <a href={settings.profileUrl} target="_blank" rel="noopener noreferrer">{settings.profileUrl}</a> · {settings.publicRepoCount} public repositories{settings.lastSyncAt ? ` · last sync ${fmtDate(settings.lastSyncAt)}` : ''}</p>}
        <p className="a-help">Sync never overwrites fields you have edited by hand. Server-side token (optional) is configured with the GITHUB_TOKEN environment variable, never here.</p>
      </section>

      <div className="a-tabs" role="tablist" aria-label="Repository state">
        {[['candidate', 'To review'], ['imported', 'Imported'], ['ignored', 'Ignored']].map(([k, l]) => <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l} <span>{counts[k]}</span></button>)}
      </div>
      {shown.length === 0 && <div className="a-empty"><p>{settings.username ? 'Nothing here. Press “Sync GitHub” to fetch repositories.' : 'Save your GitHub username first.'}</p></div>}
      <div className="a-repos">
        {shown.map((r) => (
          <article key={r._id} className="a-card repo">
            <div className="a-row between"><h3>{r.github.name}</h3><div className="a-row tight">{r.featured && <Badge tone="accent">Featured</Badge>}{r.importState === 'imported' && <Badge tone={r.visibility === 'public' ? 'green' : ''}>{r.visibility === 'public' ? 'Public' : 'Hidden'}</Badge>}{r.github.isFork && <Badge>Fork</Badge>}</div></div>
            <p className="a-sub">{r.github.description || 'No description'}</p>
            <p className="a-meta"><span>{r.github.language || '—'}</span><span>★ {r.github.stars}</span><span>⑂ {r.github.forks}</span><span>Updated {fmtDate(r.github.updatedAt).split(',')[0]}</span></p>
            <div className="a-row">
              {r.importState === 'candidate' && <><button className="a-btn primary sm" disabled={!!busy} onClick={() => act(r, 'import')}>Import</button><button className="a-btn sm" disabled={!!busy} onClick={() => act(r, 'featured')}>Import as featured</button><button className="a-btn sm ghost" disabled={!!busy} onClick={() => act(r, 'ignore')}>Ignore</button></>}
              {r.importState === 'imported' && <><button className="a-btn sm" disabled={!!busy} onClick={() => act(r, r.visibility === 'public' ? 'hidden' : 'show')}>{r.visibility === 'public' ? 'Hide' : 'Show'}</button><button className="a-btn sm" disabled={!!busy} onClick={() => act(r, r.featured ? 'unfeature' : 'featured')}>{r.featured ? 'Unfeature' : 'Feature'}</button><Link className="a-btn sm" to="/admin/projects">Edit in Projects</Link><button className="a-btn sm ghost" disabled={!!busy} onClick={() => act(r, 'ignore')}>Ignore</button></>}
              {r.importState === 'ignored' && <button className="a-btn sm" disabled={!!busy} onClick={() => act(r, 'restore')}>Restore</button>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------- Resume -------------------------------- */
export function Resume() {
  const { toast, confirm } = useToast();
  const [list, setList] = useState(null);
  const load = useCallback(() => admin.get('/resumes').then(setList).catch((e) => toast(e.message, 'error')), [toast]);
  useEffect(() => { load(); }, [load]);
  const upload = async (file, activate) => { try { await admin.upload(`/resumes${activate ? '?activate=true' : ''}`, file, 'pdf', { label: file.name.replace(/\.pdf$/i, '') }); toast('CV uploaded'); load(); } catch (e) { toast(e.message, 'error'); } };
  return (
    <div className="a-page">
      <div className="a-page-head"><div><h1>Resume / CV</h1><p className="a-sub">The public “Download CV” buttons always point to the active CV. Replace it any time without touching code.</p></div></div>
      <section className="a-card">
        <h2>Upload a new CV (PDF, max 10 MB)</h2>
        <div className="a-row">
          <label className="a-btn primary file"><input type="file" accept="application/pdf" hidden onChange={(e) => { if (e.target.files[0]) upload(e.target.files[0], true); e.target.value = ''; }} />Upload &amp; set active</label>
          <label className="a-btn file"><input type="file" accept="application/pdf" hidden onChange={(e) => { if (e.target.files[0]) upload(e.target.files[0], false); e.target.value = ''; }} />Upload without activating</label>
        </div>
      </section>
      {list === null ? <p className="a-sub" role="status">Loading…</p> : list.length === 0 ? <div className="a-empty"><p>No CV uploaded yet.</p></div> : (
        <div className="a-table-wrap"><table className="a-table"><thead><tr><th>File</th><th>Uploaded</th><th>Status</th><th className="act">Actions</th></tr></thead><tbody>
          {list.map((r) => (
            <tr key={r._id}>
              <td data-label="File"><b>{r.filename || r.label}</b><div className="a-sub">{r.size ? `${(r.size / 1024).toFixed(0)} KB` : ''}</div></td>
              <td data-label="Uploaded">{fmtDate(r.createdAt)}</td>
              <td data-label="Status">{r.active ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}</td>
              <td className="act" data-label="Actions"><div className="a-row tight">
                <a className="a-btn sm" href={assetUrl(r.url)} target="_blank" rel="noopener noreferrer">Open</a>
                {!r.active && <button className="a-btn sm" onClick={async () => { try { await admin.put(`/resumes/${r._id}/activate`); toast('Active CV changed'); load(); } catch (e) { toast(e.message, 'error'); } }}>Set active</button>}
                <button className="a-btn sm danger-ghost" onClick={async () => { if (await confirm(`Delete "${r.filename || r.label}"?${r.active ? ' It is the active CV, so the public CV buttons will be hidden.' : ''}`, { okLabel: 'Delete' })) { try { await admin.del(`/resumes/${r._id}`); toast('Deleted'); load(); } catch (e) { toast(e.message, 'error'); } } }}>Delete</button>
              </div></td>
            </tr>
          ))}
        </tbody></table></div>
      )}
    </div>
  );
}

/* ------------------------------- Messages ------------------------------- */
export function Messages() {
  const { toast, confirm } = useToast();
  const [list, setList] = useState(null);
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(null);
  const load = useCallback(() => admin.get(`/messages${status ? `?status=${status}` : ''}`).then(setList).catch((e) => toast(e.message, 'error')), [status, toast]);
  useEffect(() => { load(); }, [load]);
  const setSt = async (m, s) => { try { const u = await admin.patch(`/messages/${m._id}`, { status: s }); setOpen((o) => (o?._id === m._id ? u : o)); load(); } catch (e) { toast(e.message, 'error'); } };
  const view = (m) => { setOpen(m); if (m.status === 'unread') setSt(m, 'read'); };
  const del = async (m) => { if (await confirm(`Delete the message from ${m.name}?`, { okLabel: 'Delete' })) { try { await admin.del(`/messages/${m._id}`); setOpen(null); toast('Deleted'); load(); } catch (e) { toast(e.message, 'error'); } } };
  return (
    <div className="a-page">
      <div className="a-page-head"><div><h1>Messages</h1><p className="a-sub">Sent from the public contact form. Only you can see these.</p></div></div>
      <div className="a-tabs" role="tablist" aria-label="Message status">{[['', 'All'], ['unread', 'Unread'], ['read', 'Read'], ['archived', 'Archived']].map(([k, l]) => <button key={k} role="tab" aria-selected={status === k} className={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{l}</button>)}</div>
      {list === null ? <p className="a-sub" role="status">Loading…</p> : list.length === 0 ? <div className="a-empty"><p>No messages.</p></div> : (
        <div className="a-table-wrap"><table className="a-table"><thead><tr><th>From</th><th>Subject</th><th>Date</th><th>Status</th><th className="act">Actions</th></tr></thead><tbody>
          {list.map((m) => (
            <tr key={m._id} className={m.status === 'unread' ? 'unread' : ''}>
              <td data-label="From"><b>{m.name}</b><div className="a-sub">{m.email}</div></td>
              <td data-label="Subject">{m.subject}</td><td data-label="Date">{fmtDate(m.createdAt)}</td>
              <td data-label="Status"><Badge tone={m.status === 'unread' ? 'accent' : ''}>{m.status}</Badge></td>
              <td className="act" data-label="Actions"><div className="a-row tight"><button className="a-btn sm" onClick={() => view(m)}>Open</button><button className="a-btn sm" onClick={() => setSt(m, m.status === 'archived' ? 'read' : 'archived')}>{m.status === 'archived' ? 'Unarchive' : 'Archive'}</button><button className="a-btn sm danger-ghost" onClick={() => del(m)}>Delete</button></div></td>
            </tr>
          ))}
        </tbody></table></div>
      )}
      {open && (
        <Modal title={open.subject} onClose={() => setOpen(null)}>
          <dl className="a-dl"><dt>From</dt><dd>{open.name} &lt;<a href={`mailto:${open.email}`}>{open.email}</a>&gt;</dd><dt>Date</dt><dd>{fmtDate(open.createdAt)}</dd></dl>
          {/* rendered as plain text: React escapes it, so message content can never run as HTML */}
          <p className="a-msg">{open.message}</p>
          <div className="a-row end"><a className="a-btn primary" href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject}`)}`}>Reply</a><button className="a-btn" onClick={() => setSt(open, open.status === 'unread' ? 'read' : 'unread')}>Mark {open.status === 'unread' ? 'read' : 'unread'}</button></div>
        </Modal>
      )}
    </div>
  );
}

/* --------------------------------- Media --------------------------------- */
export function Media() {
  const { toast, confirm } = useToast();
  const [list, setList] = useState(null);
  const load = useCallback(() => admin.get('/media').then(setList).catch((e) => toast(e.message, 'error')), [toast]);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="a-page">
      <div className="a-page-head"><div><h1>Media</h1><p className="a-sub">Everything uploaded through the dashboard. Copy a URL to reuse it. Images ≤ 8 MB, videos ≤ 50 MB.</p></div><div className="a-row"><UploadButton onDone={load} label="Upload images" /><UploadButton kind="video" onDone={load} label="Upload video" /></div></div>
      {list === null ? <p className="a-sub" role="status">Loading…</p> : list.length === 0 ? <div className="a-empty"><p>No uploads yet.</p></div> : (
        <div className="a-media-grid">
          {list.map((m) => (
            <figure key={m._id} className="a-card media">
              {m.kind === 'image' ? <img src={assetUrl(m.url)} alt="" loading="lazy" /> : <div className="a-fileicon"><Icon name={m.kind === 'video' ? 'play' : 'file'} size={28} /></div>}
              <figcaption><span title={m.filename}>{m.filename || m.kind}</span>
                <div className="a-row tight">
                  <button className="a-btn sm" onClick={() => { navigator.clipboard?.writeText(assetUrl(m.url)).then(() => toast('URL copied')).catch(() => toast('Copy failed', 'error')); }}>Copy URL</button>
                  <button className="a-btn sm danger-ghost" onClick={async () => { if (await confirm('Delete this file permanently? Anything using it will show a broken image.', { okLabel: 'Delete' })) { try { await admin.del(`/media/${m._id}`); load(); } catch (e) { toast(e.message, 'error'); } } }}>Delete</button>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------- Account -------------------------------- */
export function Account({ me, onMe, onLogout }) {
  const { toast } = useToast();
  const [prof, setProf] = useState({ name: me.name || '', email: me.email });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [err, setErr] = useState({});
  const saveProfile = async (e) => { e.preventDefault(); try { const r = await auth.updateMe(prof); onMe(r.admin); toast('Account updated'); } catch (ex) { toast(ex.message, 'error'); } };
  const savePw = async (e) => {
    e.preventDefault(); setErr({});
    if (pw.newPassword !== pw.confirm) return setErr({ confirm: 'Passwords do not match' });
    try { const r = await auth.password({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }); setToken(r.token); setPw({ currentPassword: '', newPassword: '', confirm: '' }); toast('Password changed. Other sessions were signed out.'); }
    catch (ex) { setErr(flatErrors(ex)); toast(ex.message, 'error'); }
    return undefined;
  };
  return (
    <div className="a-page">
      <div className="a-page-head"><div><h1>Admin Account</h1></div><button className="a-btn" onClick={onLogout}>Sign out</button></div>
      <form className="a-card" onSubmit={saveProfile}><h2>Account</h2>
        <FormFields fields={[T('name', 'Name'), T('email', 'Login email', { type: 'email' })]} value={prof} onChange={setProf} />
        <div className="a-row end"><button className="a-btn primary">Save account</button></div></form>
      <form className="a-card" onSubmit={savePw}><h2>Change password</h2>
        <FormFields fields={[T('currentPassword', 'Current password', { type: 'password' }), T('newPassword', 'New password', { type: 'password', help: 'At least 12 characters.' }), T('confirm', 'Repeat new password', { type: 'password' })]} value={pw} onChange={setPw} errors={err} />
        <div className="a-row end"><button className="a-btn primary">Change password</button></div></form>
    </div>
  );
}

/* --------------------------------- Login --------------------------------- */
export function Login({ onLogin }) {
  const [v, setV] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await auth.login(v.email.trim(), v.password); setToken(r.token); onLogin(r.admin); }
    catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };
  return (
    <main className="a-login">
      <form onSubmit={submit} className="a-login-card" aria-labelledby="login-h">
        <div className="a-logo" aria-hidden="true">FR</div>
        <h1 id="login-h">Admin sign in</h1>
        <p className="a-sub">Private area. Authorised access only.</p>
        <div className="a-field"><label htmlFor="l-email">Email</label><input id="l-email" className="a-input" type="email" autoComplete="username" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} required autoFocus /></div>
        <div className="a-field"><label htmlFor="l-pw">Password</label><input id="l-pw" className="a-input" type="password" autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} required /></div>
        {err && <p className="a-err" role="alert">{err}</p>}
        <button className="a-btn primary block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <a className="a-back" href="/">← Back to site</a>
      </form>
    </main>
  );
}
export { getToken };
