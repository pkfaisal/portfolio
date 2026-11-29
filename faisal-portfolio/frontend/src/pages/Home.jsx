import { useMemo } from 'react';
import { useSite } from '../lib/site.jsx';
import { siteBase, useSeo } from '../lib/seo.js';
import { imgUrl } from '../lib/img.js';
import Hero from '../components/Hero.jsx';
import Marquee from '../components/Marquee.jsx';
import { About, Profile } from '../components/AboutProfile.jsx';
import Skills from '../components/Skills.jsx';
import Featured from '../components/Featured.jsx';
import Projects from '../components/Projects.jsx';
import { Certifications, Contact, Education, GitHub, Resume } from '../components/Sections.jsx';

export default function Home() {
  const { site } = useSite();
  const { profile, settings, socials } = site;

  const jsonLd = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.title,
    description: settings.metaDescription,
    url: siteBase(),
    email: profile.email ? `mailto:${profile.email}` : undefined,
    address: profile.location ? { '@type': 'PostalAddress', addressLocality: 'Jhang', addressRegion: 'Punjab', addressCountry: 'PK' } : undefined,
    alumniOf: profile.institution ? { '@type': 'CollegeOrUniversity', name: profile.institution } : undefined,
    knowsAbout: site.skills.map((s) => s.name),
    knowsLanguage: profile.languages,
    image: profile.profileImage ? imgUrl(profile.profileImage, 800) : undefined,
    sameAs: [site.github?.profileUrl, ...socials.filter((s) => /^https?:/.test(s.url)).map((s) => s.url)].filter(Boolean),
  }), [profile, settings, socials, site.skills, site.github]);

  useSeo({
    title: settings.title,
    description: settings.metaDescription,
    image: settings.seo?.ogImage || (profile.profileImage ? imgUrl(profile.profileImage, 1200) : ''),
    keywords: settings.seo?.keywords,
    path: '/',
    jsonLd,
  });

  return (
    <main id="main">
      <Hero />
      <Marquee />
      <About />
      <Profile />
      <Skills />
      <Featured />
      <Projects />
      <Education />
      <Certifications />
      <GitHub />
      <Resume />
      <Contact />
    </main>
  );
}
