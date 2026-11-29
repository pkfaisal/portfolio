/**
 * Writes the CV seed content to frontend/src/content/defaults.json in the same shape as
 * GET /api/public/site. The frontend uses it as an offline/first-paint fallback only.
 * (Does not need a database or env vars.)   npm run sync-defaults
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed } from '../seedData.js';
import { slugify } from '../utils/slug.js';

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../frontend/src/content/defaults.json');
const withId = (arr, key) => arr.map((x, i) => ({ id: `${key}-${i}`, ...x }));

const site = {
  profile: seed.profile,
  settings: seed.settings,
  socials: seed.socials,
  education: withId(seed.education, 'edu'),
  skills: withId(seed.skills, 'skill'),
  certifications: withId(seed.certifications, 'cert'),
  projects: seed.projects.map((p, i) => ({
    id: `project-${i}`,
    slug: slugify(p.title),
    ...p,
    metric: p.metric || null,
    github: null,
  })),
  github: seed.github,
  resume: null,
};
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${JSON.stringify(site, null, 2)}\n`);
console.log('Wrote', out); // eslint-disable-line no-console
