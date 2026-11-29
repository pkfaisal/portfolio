import { lazy, Suspense, useEffect } from 'react';
import { Router, Link, matchPath, useRouter } from './lib/router.jsx';
import { SiteProvider, ThemeProvider, useSite } from './lib/site.jsx';
import Nav from './components/Nav.jsx';
import { ScrollProgress } from './components/Chrome.jsx';
import Intro from './components/Intro.jsx';
import { Footer } from './components/Sections.jsx';
import Home from './pages/Home.jsx';
import ProjectPage from './pages/ProjectPage.jsx';

// Admin is code-split: public visitors never download it.
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

function NotFound() {
  return (
    <main id="main" className="section notfound">
      <p className="mono">404</p><h1>This page does not exist.</h1>
      <Link to="/" className="btn btn-solid">Back home</Link>
    </main>
  );
}

function Analytics() {
  const { site } = useSite();
  const id = site.settings?.gaId;
  useEffect(() => {
    if (!/^G-[A-Z0-9]+$/.test(id || '') || document.getElementById('ga-script')) return;
    const s = document.createElement('script');
    s.id = 'ga-script'; s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
    window.gtag('js', new Date()); window.gtag('config', id);
  }, [id]);
  return null;
}

function Public() {
  const { path } = useRouter();
  const project = matchPath('/projects/:slug', path);
  let page = <NotFound />;
  if (path === '/') page = <Home />;
  else if (project) page = <ProjectPage key={project.slug} slug={project.slug} />;
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main-wrap')?.focus(); document.getElementById('main')?.scrollIntoView(); }}>Skip to content</a>
      {path === '/' && <Intro />}
      <ScrollProgress />
      <Nav />
      <div tabIndex={-1} id="main-wrap">{page}</div>
      <Footer />
      <Analytics />
    </>
  );
}

function Shell() {
  const { path } = useRouter();
  if (path === '/admin' || path.startsWith('/admin/')) {
    return <Suspense fallback={<div className="admin-boot" role="status">Loading admin…</div>}><AdminApp /></Suspense>;
  }
  return <Public />;
}

export default function App() {
  return (
    <ThemeProvider>
      <SiteProvider>
        <Router><Shell /></Router>
      </SiteProvider>
    </ThemeProvider>
  );
}
