/**
 * Loads the CV-based starting content into an EMPTY database. Safe to re-run:
 * each collection is only seeded when it has no documents, so it never overwrites admin edits.
 *   npm run seed
 */
import mongoose from 'mongoose';
import { config } from './config.js';
import {
  Certification, Education, GitHubSettings, Profile, Project, Skill, SocialLink, WebsiteSettings,
} from './models/index.js';
import { seed } from './seedData.js';
import { slugify } from './utils/slug.js';

async function seedIfEmpty(Model, docs, label) {
  if ((await Model.countDocuments()) > 0) return console.log(`- ${label}: already has data, skipped`); // eslint-disable-line no-console
  await Model.insertMany(docs);
  return console.log(`- ${label}: seeded ${docs.length}`); // eslint-disable-line no-console
}

await mongoose.connect(config.mongoUri);
if (!(await Profile.exists({ key: 'main' }))) await Profile.create({ key: 'main', ...seed.profile });
if (!(await WebsiteSettings.exists({ key: 'main' }))) await WebsiteSettings.create({ key: 'main', ...seed.settings });
if (!(await GitHubSettings.exists({ key: 'main' }))) await GitHubSettings.create({ key: 'main', ...seed.github });
await seedIfEmpty(SocialLink, seed.socials, 'social links');
await seedIfEmpty(Education, seed.education, 'education');
await seedIfEmpty(Skill, seed.skills, 'skills');
await seedIfEmpty(Certification, seed.certifications, 'certifications');
await seedIfEmpty(Project, seed.projects.map((p) => ({ ...p, slug: slugify(p.title) })), 'projects');
console.log('Seed complete.'); // eslint-disable-line no-console
await mongoose.disconnect();
