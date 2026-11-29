import { Certification, Education, GitHubSettings, Profile, Project, Resume, Skill, SocialLink, WebsiteSettings } from '../models/index.js';

/** Only the fields a visitor should ever see. Internal flags (customizedFields, importState...) stay private. */
export function publicProject(p) {
  return {
    id: String(p._id),
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    category: p.category,
    year: p.year,
    technologies: p.technologies || [],
    features: p.features || [],
    githubUrl: p.githubUrl,
    liveUrl: p.liveUrl,
    mainImage: p.mainImage,
    relatedImages: p.relatedImages || [],
    screenshots: p.screenshots || [],
    video: p.video,
    videoPoster: p.videoPoster,
    metric: p.metric?.value ? p.metric : null,
    caseStudy: p.caseStudy || {},
    featured: Boolean(p.featured),
    order: p.order,
    github: p.github
      ? {
          stars: p.github.stars,
          forks: p.github.forks,
          language: p.github.language,
          languages: p.github.languages,
          topics: p.github.topics,
          updatedAt: p.github.updatedAt,
          previewImage: p.github.previewImage,
          name: p.github.name,
        }
      : null,
  };
}

export const visibleProjectFilter = { visibility: 'public', importState: { $in: ['manual', 'imported'] } };

export async function buildPublicSite() {
  const [profile, settings, socials, education, skills, certifications, projects, gh, resume] = await Promise.all([
    Profile.findOne({ key: 'main' }).lean(),
    WebsiteSettings.findOne({ key: 'main' }).lean(),
    SocialLink.find({ enabled: true }).sort({ order: 1 }).lean(),
    Education.find().sort({ order: 1 }).lean(),
    Skill.find().sort({ order: 1 }).lean(),
    Certification.find().sort({ order: 1 }).lean(),
    Project.find(visibleProjectFilter).sort({ order: 1 }).lean(),
    GitHubSettings.findOne({ key: 'main' }).lean(),
    Resume.findOne({ active: true }).lean(),
  ]);

  const strip = ({ _id, createdAt, updatedAt, key, __v, ...rest }) => ({ id: String(_id), ...rest });
  const p = profile ? strip(profile) : {};
  if (!p.showPhone) p.phone = ''; // phone is only public when explicitly enabled

  return {
    profile: p,
    settings: settings ? strip(settings) : {},
    socials: socials.map(({ platform, label, url, order }) => ({ platform, label, url, order })),
    education: education.map(strip),
    skills: skills.map(strip),
    certifications: certifications.map(strip),
    projects: projects.map(publicProject),
    github: {
      username: gh?.username || '',
      profileUrl: gh?.profileUrl || '',
      avatarUrl: gh?.avatarUrl || '',
      publicRepoCount: gh?.publicRepoCount || 0,
      lastSyncAt: gh?.lastSyncAt || null,
    },
    resume: resume ? { url: resume.url, label: resume.label || 'Resume', updatedAt: resume.updatedAt } : null,
  };
}
