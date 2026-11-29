import { Router } from 'express';
import { config } from '../config.js';
import { ContactMessage, Project } from '../models/index.js';
import { asyncH, contactLimiter, validate } from '../middleware/index.js';
import { contactSchema } from '../schemas.js';
import { buildPublicSite, publicProject, visibleProjectFilter } from '../utils/publicSite.js';
import { notifyNewMessage } from '../utils/mailer.js';

const router = Router();
const cache = (res) => res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');

router.get('/site', asyncH(async (req, res) => {
  cache(res);
  res.json(await buildPublicSite());
}));

router.get('/projects/:slug', asyncH(async (req, res) => {
  const project = await Project.findOne({ slug: req.params.slug, ...visibleProjectFilter }).lean();
  if (!project) return res.status(404).json({ message: 'Project not found' });
  cache(res);
  return res.json(publicProject(project));
}));

router.post('/contact', contactLimiter, validate(contactSchema), asyncH(async (req, res) => {
  const { website, ...data } = req.body;
  if (website) return res.status(201).json({ ok: true }); // honeypot tripped: pretend success, store nothing
  const saved = await ContactMessage.create(data);
  notifyNewMessage(saved); // fire and forget
  return res.status(201).json({ ok: true });
}));

/** Mounted at the site root as /sitemap.xml */
export const sitemap = asyncH(async (req, res) => {
  const base = config.siteUrl;
  const projects = await Project.find(visibleProjectFilter).select('slug updatedAt').lean();
  const urls = [
    { loc: `${base}/`, priority: '1.0' },
    ...projects.map((p) => ({ loc: `${base}/projects/${p.slug}`, lastmod: p.updatedAt.toISOString().slice(0, 10), priority: '0.7' })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.priority}</priority></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
});

export default router;
