import { Router } from 'express';
import multer from 'multer';
import {
  Certification, ContactMessage, Education, GitHubSettings, Media, Profile, Project, Resume, Skill, SocialLink, WebsiteSettings, getSingleton,
} from '../models/index.js';
import { HttpError, asyncH, requireAdmin, uploadLimiter, validId, validate } from '../middleware/index.js';
import {
  certificationSchema, educationSchema, githubSettingsSchema, idList, profileSchema, projectSchema, skillSchema, socialLinkSchema, websiteSettingsSchema,
} from '../schemas.js';
import { MAX_UPLOAD, removeFile, storeFile } from '../utils/storage.js';
import { fetchLanguages, fetchPublicRepos, fetchRepoByUrl, fetchUser } from '../utils/github.js';
import { uniqueSlug } from '../utils/slug.js';

const router = Router();
router.use(requireAdmin);

/* ------------------------------------------------------------------ */
/* Generic CRUD + reorder for simple ordered collections               */
/* ------------------------------------------------------------------ */
function crud(Model, schema) {
  const r = Router();
  r.get('/', asyncH(async (req, res) => res.json(await Model.find().sort({ order: 1, createdAt: 1 }).lean())));
  r.post('/', validate(schema), asyncH(async (req, res) => {
    const order = await Model.countDocuments();
    res.status(201).json(await Model.create({ ...req.body, order }));
  }));
  r.put('/reorder', validate(idList), asyncH(async (req, res) => {
    await Model.bulkWrite(req.body.ids.map((id, order) => ({ updateOne: { filter: { _id: id }, update: { $set: { order } } } })));
    res.json({ ok: true });
  }));
  r.put('/:id', validId(), validate(schema.partial()), asyncH(async (req, res) => {
    const doc = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!doc) throw new HttpError(404, 'Not found');
    res.json(doc);
  }));
  r.delete('/:id', validId(), asyncH(async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) throw new HttpError(404, 'Not found');
    res.json({ ok: true });
  }));
  return r;
}
router.use('/education', crud(Education, educationSchema));
router.use('/skills', crud(Skill, skillSchema));
router.use('/certifications', crud(Certification, certificationSchema));
router.use('/social-links', crud(SocialLink, socialLinkSchema));

/* ------------------------------------------------------------------ */
/* Singletons                                                          */
/* ------------------------------------------------------------------ */
router.get('/profile', asyncH(async (req, res) => res.json(await getSingleton(Profile, { name: 'Faisal Ramzan' }))));
router.put('/profile', validate(profileSchema), asyncH(async (req, res) => {
  res.json(await Profile.findOneAndUpdate({ key: 'main' }, { $set: req.body }, { new: true, upsert: true, runValidators: true }));
}));

router.get('/settings', asyncH(async (req, res) => res.json(await getSingleton(WebsiteSettings))));
router.put('/settings', validate(websiteSettingsSchema), asyncH(async (req, res) => {
  // flatten nested seo so a partial update does not wipe sibling keys
  const { seo, ...rest } = req.body;
  const $set = { ...rest };
  if (seo) Object.entries(seo).forEach(([k, v]) => { $set[`seo.${k}`] = v; });
  res.json(await WebsiteSettings.findOneAndUpdate({ key: 'main' }, { $set }, { new: true, upsert: true, runValidators: true }));
}));

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */
const GITHUB_TRACKED = ['title', 'summary', 'technologies', 'githubUrl', 'liveUrl', 'category', 'year'];
const listFilter = { importState: { $in: ['manual', 'imported'] } };

router.get('/projects', asyncH(async (req, res) => res.json(await Project.find(listFilter).sort({ order: 1, createdAt: 1 }).lean())));

router.post('/projects', validate(projectSchema), asyncH(async (req, res) => {
  const slug = await uniqueSlug(Project, req.body.title);
  const order = await Project.countDocuments();
  res.status(201).json(await Project.create({ ...req.body, slug, order, source: 'manual', importState: 'manual' }));
}));

router.put('/projects/reorder', validate(idList), asyncH(async (req, res) => {
  await Project.bulkWrite(req.body.ids.map((id, order) => ({ updateOne: { filter: { _id: id }, update: { $set: { order } } } })));
  res.json({ ok: true });
}));

router.put('/projects/:id', validId(), validate(projectSchema.partial()), asyncH(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new HttpError(404, 'Not found');
  if (project.source === 'github') {
    // remember what was edited by hand so GitHub sync never overwrites it
    const custom = new Set(project.customizedFields);
    GITHUB_TRACKED.forEach((f) => {
      if (f in req.body && JSON.stringify(req.body[f]) !== JSON.stringify(project[f])) custom.add(f);
    });
    project.customizedFields = [...custom];
  }
  if (req.body.title && req.body.title !== project.title) project.slug = await uniqueSlug(Project, req.body.title, project._id);
  project.set(req.body);
  await project.save();
  res.json(project);
}));

router.patch('/projects/:id/flags', validId(), validate(projectSchema.pick({ featured: true, visibility: true }).partial()), asyncH(async (req, res) => {
  const doc = await Project.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
  if (!doc) throw new HttpError(404, 'Not found');
  res.json(doc);
}));

router.delete('/projects/:id', validId(), asyncH(async (req, res) => {
  const doc = await Project.findById(req.params.id);
  if (!doc) throw new HttpError(404, 'Not found');
  if (doc.source === 'github') {
    // keep the record so a later sync does not re-offer it, but take it off the site
    doc.importState = 'ignored';
    doc.visibility = 'hidden';
    await doc.save();
  } else {
    await doc.deleteOne();
  }
  res.json({ ok: true });
}));

/* ------------------------------------------------------------------ */
/* GitHub                                                              */
/* ------------------------------------------------------------------ */
const ghFields = (repo) => ({
  title: repo.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
  summary: repo.description || '',
  technologies: [...new Set([...(repo.languages?.length ? repo.languages : [repo.language]), ...repo.topics])].filter(Boolean).slice(0, 12),
  githubUrl: repo.url,
  liveUrl: repo.homepage || '',
  year: repo.pushedAt ? String(new Date(repo.pushedAt).getFullYear()) : '',
});

router.get('/github', asyncH(async (req, res) => {
  const [settings, repos] = await Promise.all([
    getSingleton(GitHubSettings),
    Project.find({ source: 'github' }).sort({ 'github.updatedAt': -1 }).lean(),
  ]);
  res.json({ settings, repos });
}));

router.put('/github/settings', validate(githubSettingsSchema), asyncH(async (req, res) => {
  const { username } = req.body;
  if (!username) {
    return res.json(await GitHubSettings.findOneAndUpdate({ key: 'main' }, { $set: { username: '', profileUrl: '', avatarUrl: '', publicRepoCount: 0 } }, { new: true, upsert: true }));
  }
  const user = await fetchUser(username); // also verifies the account exists
  return res.json(await GitHubSettings.findOneAndUpdate(
    { key: 'main' },
    { $set: { username: user.login, profileUrl: user.profileUrl, avatarUrl: user.avatarUrl, publicRepoCount: user.publicRepos } },
    { new: true, upsert: true }
  ));
}));

router.post('/github/lookup', asyncH(async (req, res) => res.json(await fetchRepoByUrl(req.body?.url))));

router.post('/github/sync', asyncH(async (req, res) => {
  const settings = await getSingleton(GitHubSettings);
  if (!settings.username) throw new HttpError(400, 'Set your GitHub username first');
  const [user, repos] = await Promise.all([fetchUser(settings.username), fetchPublicRepos(settings.username)]);
  let added = 0;
  let updated = 0;
  let order = await Project.countDocuments();
  for (const repo of repos) {
    // eslint-disable-next-line no-await-in-loop
    const existing = await Project.findOne({ 'github.id': repo.id });
    if (existing) {
      const keep = existing.github?.languages?.length > 1 ? existing.github.languages : repo.languages;
      existing.github = { ...repo, languages: keep };
      if (existing.importState === 'imported') {
        const fresh = ghFields({ ...repo, languages: keep });
        // never overwrite anything the admin customised
        Object.entries(fresh).forEach(([k, v]) => { if (!existing.customizedFields.includes(k)) existing.set(k, v); });
      }
      // eslint-disable-next-line no-await-in-loop
      await existing.save();
      updated += 1;
    } else {
      const fields = ghFields(repo);
      // eslint-disable-next-line no-await-in-loop
      const slug = await uniqueSlug(Project, fields.title);
      // eslint-disable-next-line no-await-in-loop
      await Project.create({ ...fields, slug, source: 'github', importState: 'candidate', visibility: 'hidden', github: repo, order: order++ });
      added += 1;
    }
  }
  await GitHubSettings.updateOne({ key: 'main' }, { $set: { publicRepoCount: user.publicRepos, avatarUrl: user.avatarUrl, profileUrl: user.profileUrl, lastSyncAt: new Date() } });
  res.json({ added, updated, total: repos.length });
}));

router.post('/github/repos/:id/action', validId(), asyncH(async (req, res) => {
  const { action } = req.body || {};
  const project = await Project.findOne({ _id: req.params.id, source: 'github' });
  if (!project) throw new HttpError(404, 'Repository not found');
  switch (action) {
    case 'import':
    case 'featured': {
      if (project.importState !== 'imported') {
        const langs = await fetchLanguages(project.github.fullName);
        if (langs.length) {
          project.github.languages = langs;
          if (!project.customizedFields.includes('technologies')) project.technologies = [...new Set([...langs, ...(project.github.topics || [])])].slice(0, 12);
        }
      }
      project.importState = 'imported';
      project.visibility = 'public';
      if (action === 'featured') project.featured = true;
      break;
    }
    case 'unfeature': project.featured = false; break;
    case 'show': project.importState = 'imported'; project.visibility = 'public'; break;
    case 'hidden': project.visibility = 'hidden'; break;
    case 'ignore': project.importState = 'ignored'; project.visibility = 'hidden'; project.featured = false; break;
    case 'restore': project.importState = 'candidate'; break;
    default: throw new HttpError(400, 'Unknown action');
  }
  await project.save();
  res.json(project);
}));

/** Replace customised fields with fresh GitHub data. Requires explicit confirmation. */
router.post('/projects/:id/reset-from-github', validId(), asyncH(async (req, res) => {
  if (req.body?.confirm !== true) throw new HttpError(400, 'Confirmation required: this overwrites your custom edits');
  const project = await Project.findOne({ _id: req.params.id, source: 'github' });
  if (!project?.github) throw new HttpError(404, 'Not a GitHub project');
  project.set(ghFields(project.github));
  project.customizedFields = [];
  await project.save();
  res.json(project);
}));

/* ------------------------------------------------------------------ */
/* Media + Resume uploads                                              */
/* ------------------------------------------------------------------ */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD, files: 1 } });
const kindOf = (req) => (['image', 'video', 'pdf'].includes(req.query.kind) ? req.query.kind : 'image');

router.get('/media', asyncH(async (req, res) => res.json(await Media.find().sort({ createdAt: -1 }).limit(300).lean())));

router.post('/media', uploadLimiter, upload.single('file'), asyncH(async (req, res) => {
  const kind = kindOf(req);
  const stored = await storeFile(req.file, kind);
  res.status(201).json(await Media.create({ ...stored, filename: String(req.file.originalname || '').slice(0, 200) }));
}));

router.delete('/media/:id', validId(), asyncH(async (req, res) => {
  const m = await Media.findByIdAndDelete(req.params.id);
  if (!m) throw new HttpError(404, 'Not found');
  await removeFile(m);
  res.json({ ok: true });
}));

router.get('/resumes', asyncH(async (req, res) => res.json(await Resume.find().sort({ createdAt: -1 }).lean())));

router.post('/resumes', uploadLimiter, upload.single('file'), asyncH(async (req, res) => {
  const stored = await storeFile(req.file, 'pdf');
  const first = (await Resume.countDocuments()) === 0;
  const makeActive = first || req.query.activate === 'true';
  if (makeActive) await Resume.updateMany({}, { $set: { active: false } });
  const doc = await Resume.create({
    url: stored.url, publicId: stored.publicId, storage: stored.storage, size: stored.size,
    filename: String(req.file.originalname || '').slice(0, 200), label: String(req.body?.label || 'Resume').slice(0, 120), active: makeActive,
  });
  res.status(201).json(doc);
}));

router.put('/resumes/:id/activate', validId(), asyncH(async (req, res) => {
  const doc = await Resume.findById(req.params.id);
  if (!doc) throw new HttpError(404, 'Not found');
  await Resume.updateMany({}, { $set: { active: false } });
  doc.active = true;
  await doc.save();
  res.json(doc);
}));

router.delete('/resumes/:id', validId(), asyncH(async (req, res) => {
  const doc = await Resume.findByIdAndDelete(req.params.id);
  if (!doc) throw new HttpError(404, 'Not found');
  await removeFile({ storage: doc.storage, publicId: doc.publicId, kind: 'pdf' });
  res.json({ ok: true });
}));

/* ------------------------------------------------------------------ */
/* Messages + stats                                                    */
/* ------------------------------------------------------------------ */
router.get('/messages', asyncH(async (req, res) => {
  const filter = ['unread', 'read', 'archived'].includes(req.query.status) ? { status: req.query.status } : {};
  res.json(await ContactMessage.find(filter).sort({ createdAt: -1 }).limit(500).lean());
}));

router.patch('/messages/:id', validId(), asyncH(async (req, res) => {
  if (!['unread', 'read', 'archived'].includes(req.body?.status)) throw new HttpError(400, 'Invalid status');
  const doc = await ContactMessage.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!doc) throw new HttpError(404, 'Not found');
  res.json(doc);
}));

router.delete('/messages/:id', validId(), asyncH(async (req, res) => {
  const doc = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!doc) throw new HttpError(404, 'Not found');
  res.json({ ok: true });
}));

router.get('/stats', asyncH(async (req, res) => {
  const [projects, published, featured, unread, messages, skills, education, certifications, resume, gh] = await Promise.all([
    Project.countDocuments(listFilter),
    Project.countDocuments({ ...listFilter, visibility: 'public' }),
    Project.countDocuments({ ...listFilter, featured: true }),
    ContactMessage.countDocuments({ status: 'unread' }),
    ContactMessage.countDocuments(),
    Skill.countDocuments(),
    Education.countDocuments(),
    Certification.countDocuments(),
    Resume.findOne({ active: true }).lean(),
    GitHubSettings.findOne({ key: 'main' }).lean(),
  ]);
  res.json({ projects, published, featured, unread, messages, skills, education, certifications, activeResume: resume?.filename || resume?.label || null, github: gh?.username || null, lastSyncAt: gh?.lastSyncAt || null });
}));

export default router;
