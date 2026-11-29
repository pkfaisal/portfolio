import { useCallback, useEffect, useState } from 'react';
import { Link, useRouter } from '../lib/router.jsx';
import { Icon } from '../components/ui.jsx';
import { auth, getToken, setToken, setUnauthorizedHandler } from './api.js';
import { ToastProvider } from './ui.jsx';
import * as P from './pages.jsx';

const NAV = [
  ['dashboard', 'Dashboard'], ['profile', 'Profile'], ['projects', 'Projects'], ['github', 'GitHub'], ['education', 'Education'], ['skills', 'Skills'],
  ['certifications', 'Certifications'], ['resume', 'Resume'], ['social-links', 'Social Links'], ['messages', 'Messages'], ['media', 'Media'],
  ['settings', 'Website Settings'], ['seo', 'SEO Settings'], ['account', 'Admin Account'],
];

function Screen({ page, me, setMe, logout }) {
  switch (page) {
    case 'dashboard': return <P.Dashboard />;
    case 'profile': return <P.Profile />;
    case 'projects': return <P.Projects />;
    case 'github': return <P.GitHub />;
    case 'education': return <P.Education />;
    case 'skills': return <P.Skills />;
    case 'certifications': return <P.Certifications />;
    case 'resume': return <P.Resume />;
    case 'social-links': return <P.SocialLinks />;
    case 'messages': return <P.Messages />;
    case 'media': return <P.Media />;
    case 'settings': return <P.Settings />;
    case 'seo': return <P.Seo />;
    case 'account': return <P.Account me={me} onMe={setMe} onLogout={logout} />;
    default: return <div className="a-page"><h1>Not found</h1><Link className="a-btn" to="/admin/dashboard">Back to dashboard</Link></div>;
  }
}

export default function AdminApp() {
  const { path, navigate } = useRouter();
  const [me, setMe] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [menu, setMenu] = useState(false);
  const page = path.split('/')[2] || '';

  const logout = useCallback(async (silent) => {
    if (silent !== true) await auth.logout();
    setToken(''); setMe(null); navigate('/admin/login', { replace: true });
  }, [navigate]);

  useEffect(() => { setUnauthorizedHandler(() => logout(true)); }, [logout]);
  // keep the admin out of search engines
  useEffect(() => {
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m);
    const t = document.title; document.title = 'Admin | Faisal Ramzan';
    document.documentElement.classList.add('is-admin');
    return () => { m.remove(); document.title = t; document.documentElement.classList.remove('is-admin'); };
  }, []);

  useEffect(() => {
    if (!getToken()) { setChecking(false); return; }
    auth.me().then((r) => setMe(r.admin)).catch(() => setToken('')).finally(() => setChecking(false));
  }, []);

  // route guard
  useEffect(() => {
    if (checking) return;
    if (!me && page !== 'login') navigate('/admin/login', { replace: true });
    else if (me && (page === 'login' || page === '')) navigate('/admin/dashboard', { replace: true });
  }, [me, page, checking, navigate]);
  useEffect(() => setMenu(false), [page]);

  if (checking) return <div className="admin"><div className="admin-boot" role="status">Checking session…</div></div>;
  if (!me) return <div className="admin"><ToastProvider><P.Login onLogin={(a) => { setMe(a); navigate('/admin/dashboard', { replace: true }); }} /></ToastProvider></div>;

  return (
    <div className="admin">
      <ToastProvider>
        <a className="skip" href="#a-main">Skip to content</a>
        <div className={`a-shell ${menu ? 'menu-open' : ''}`}>
          <aside className="a-side" aria-label="Admin navigation">
            <div className="a-brand"><span className="a-logo sm" aria-hidden="true">FR</span><span>Admin</span></div>
            <nav>
              {NAV.map(([k, l]) => <Link key={k} to={`/admin/${k}`} className={page === k ? 'on' : ''} aria-current={page === k ? 'page' : undefined}>{l}</Link>)}
            </nav>
            <button className="a-btn block" onClick={() => logout()}>Logout</button>
          </aside>
          <div className="a-scrim" onClick={() => setMenu(false)} aria-hidden="true" />
          <div className="a-main">
            <header className="a-top">
              <button className="a-icon a-burger" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Toggle navigation"><Icon name={menu ? 'close' : 'menu'} /></button>
              <span className="a-crumb">{NAV.find(([k]) => k === page)?.[1] || 'Admin'}</span>
              <div className="a-row tight"><a className="a-btn sm" href="/" target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} />View site</a><span className="a-user" title={me.email}>{(me.name || me.email)[0].toUpperCase()}</span></div>
            </header>
            <div id="a-main" tabIndex={-1}><Screen page={page} me={me} setMe={setMe} logout={() => logout()} /></div>
          </div>
        </div>
      </ToastProvider>
    </div>
  );
}
