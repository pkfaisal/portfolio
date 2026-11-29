import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const T = { timestamps: true };
const str = (extra = {}) => ({ type: String, trim: true, default: '', ...extra });

export const SKILL_CATEGORIES = ['Frontend', 'Backend', 'Database', 'Tools', 'Other'];
export const SKILL_LEVELS = ['Primary', 'Working Knowledge', 'Basic Knowledge'];
export const SOCIAL_PLATFORMS = ['github', 'linkedin', 'facebook', 'instagram', 'youtube', 'email', 'other'];

/* ---------------- Admin ---------------- */
const adminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
    name: str({ maxlength: 100 }),
    passwordHash: { type: String, required: true, select: false },
    tokenVersion: { type: Number, default: 0 },
  },
  T
);

/* ---------------- Profile (singleton) ---------------- */
const profileSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    name: str({ required: true, maxlength: 100 }),
    title: str({ maxlength: 120 }),
    roles: [str({ maxlength: 80 })],
    secondaryTitle: str({ maxlength: 120 }),
    tagline: str({ maxlength: 300 }),
    shortBio: str({ maxlength: 2000 }),
    aboutHeading: str({ maxlength: 200 }),
    aboutBio: str({ maxlength: 4000 }),
    interests: [str({ maxlength: 80 })],
    developmentFocus: str({ maxlength: 1000 }),
    location: str({ maxlength: 120 }),
    email: str({ maxlength: 200 }),
    phone: str({ maxlength: 40 }),
    showPhone: { type: Boolean, default: false },
    profileImage: str({ maxlength: 600 }),
    degree: str({ maxlength: 120 }),
    institution: str({ maxlength: 160 }),
    languages: [str({ maxlength: 60 })],
  },
  T
);

/* ---------------- Project ---------------- */
const githubRepoSchema = new Schema(
  {
    id: Number,
    name: String,
    fullName: String,
    description: String,
    url: String,
    homepage: String,
    language: String,
    languages: [String],
    stars: Number,
    forks: Number,
    topics: [String],
    updatedAt: Date,
    pushedAt: Date,
    isFork: Boolean,
    archived: Boolean,
    previewImage: String,
  },
  { _id: false }
);

const projectSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: str({ required: true, maxlength: 140 }),
    summary: str({ maxlength: 1500 }),
    category: str({ maxlength: 80 }),
    year: str({ maxlength: 10 }),
    technologies: [str({ maxlength: 50 })],
    features: [str({ maxlength: 300 })],
    githubUrl: str({ maxlength: 500 }),
    liveUrl: str({ maxlength: 500 }),
    mainImage: str({ maxlength: 600 }),
    relatedImages: [str({ maxlength: 600 })],
    screenshots: [str({ maxlength: 600 })],
    video: str({ maxlength: 600 }),
    videoPoster: str({ maxlength: 600 }),
    metric: { value: str({ maxlength: 40 }), label: str({ maxlength: 80 }) },
    caseStudy: {
      overview: str({ maxlength: 5000 }),
      challenges: str({ maxlength: 5000 }),
      solutions: str({ maxlength: 5000 }),
      results: str({ maxlength: 5000 }),
    },
    featured: { type: Boolean, default: false },
    visibility: { type: String, enum: ['public', 'hidden'], default: 'hidden' },
    order: { type: Number, default: 0 },
    /** manual = created in admin, github = created from a GitHub repository */
    source: { type: String, enum: ['manual', 'github'], default: 'manual' },
    /** github projects: candidate (synced, not chosen), imported, ignored. manual projects: manual */
    importState: { type: String, enum: ['manual', 'candidate', 'imported', 'ignored'], default: 'manual' },
    github: githubRepoSchema,
    /** fields the admin edited by hand. GitHub sync never overwrites these. */
    customizedFields: [String],
  },
  T
);
projectSchema.index({ visibility: 1, order: 1 });

/* ---------------- Education ---------------- */
const educationSchema = new Schema(
  {
    degree: str({ required: true, maxlength: 140 }),
    institution: str({ required: true, maxlength: 160 }),
    startDate: str({ maxlength: 40 }),
    endDate: str({ maxlength: 40 }),
    cgpa: str({ maxlength: 40 }),
    marks: str({ maxlength: 40 }),
    percentage: str({ maxlength: 40 }),
    coursework: [str({ maxlength: 80 })],
    description: str({ maxlength: 2000 }),
    order: { type: Number, default: 0 },
  },
  T
);

/* ---------------- Skill ---------------- */
const skillSchema = new Schema(
  {
    name: str({ required: true, maxlength: 60 }),
    category: { type: String, enum: SKILL_CATEGORIES, default: 'Other' },
    level: { type: String, enum: SKILL_LEVELS, default: 'Working Knowledge' },
    icon: str({ maxlength: 60 }),
    description: str({ maxlength: 400 }),
    order: { type: Number, default: 0 },
  },
  T
);

/* ---------------- Certification / internship ---------------- */
const certificationSchema = new Schema(
  {
    kind: { type: String, enum: ['certificate', 'internship', 'achievement'], default: 'certificate' },
    title: str({ required: true, maxlength: 200 }),
    organization: str({ maxlength: 300 }),
    description: str({ maxlength: 2000 }),
    date: str({ maxlength: 40 }),
    file: str({ maxlength: 600 }),
    verificationUrl: str({ maxlength: 500 }),
    order: { type: Number, default: 0 },
  },
  T
);

/* ---------------- Social link ---------------- */
const socialLinkSchema = new Schema(
  {
    platform: { type: String, enum: SOCIAL_PLATFORMS, required: true },
    label: str({ maxlength: 60 }),
    url: str({ required: true, maxlength: 500 }),
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  T
);

/* ---------------- Contact message ---------------- */
const contactMessageSchema = new Schema(
  {
    name: str({ required: true, maxlength: 100 }),
    email: str({ required: true, maxlength: 200 }),
    subject: str({ required: true, maxlength: 200 }),
    message: str({ required: true, maxlength: 5000 }),
    status: { type: String, enum: ['unread', 'read', 'archived'], default: 'unread', index: true },
  },
  T
);

/* ---------------- GitHub settings (singleton) ---------------- */
const githubSettingsSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    username: str({ maxlength: 60 }),
    profileUrl: str({ maxlength: 300 }),
    avatarUrl: str({ maxlength: 400 }),
    publicRepoCount: { type: Number, default: 0 },
    lastSyncAt: Date,
  },
  T
);

/* ---------------- Website settings (singleton) ---------------- */
const websiteSettingsSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    title: str({ maxlength: 120 }),
    metaDescription: str({ maxlength: 320 }),
    favicon: str({ maxlength: 600 }),
    logo: str({ maxlength: 600 }),
    accent: str({ default: '#4338ca', match: /^#[0-9a-fA-F]{6}$/ }),
    defaultTheme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
    heroEyebrow: str({ maxlength: 80 }),
    ctaPrimary: str({ maxlength: 40 }),
    ctaSecondary: str({ maxlength: 40 }),
    ctaContact: str({ maxlength: 40 }),
    contactHeading: str({ maxlength: 120 }),
    footerText: str({ maxlength: 200 }),
    seo: {
      keywords: [str({ maxlength: 60 })],
      ogImage: str({ maxlength: 600 }),
      canonicalUrl: str({ maxlength: 300 }),
    },
    gaId: str({ maxlength: 30 }),
  },
  T
);

/* ---------------- Resume ---------------- */
const resumeSchema = new Schema(
  {
    label: str({ maxlength: 120 }),
    url: str({ required: true, maxlength: 600 }),
    publicId: str({ maxlength: 300 }),
    storage: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
    filename: str({ maxlength: 200 }),
    size: Number,
    active: { type: Boolean, default: false },
  },
  T
);

/* ---------------- Media library ---------------- */
const mediaSchema = new Schema(
  {
    url: str({ required: true, maxlength: 600 }),
    publicId: str({ maxlength: 300 }),
    storage: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
    kind: { type: String, enum: ['image', 'video', 'pdf'], required: true },
    filename: str({ maxlength: 200 }),
    mime: str({ maxlength: 80 }),
    size: Number,
  },
  T
);

export const Admin = model('Admin', adminSchema);
export const Profile = model('Profile', profileSchema);
export const Project = model('Project', projectSchema);
export const Education = model('Education', educationSchema);
export const Skill = model('Skill', skillSchema);
export const Certification = model('Certification', certificationSchema);
export const SocialLink = model('SocialLink', socialLinkSchema);
export const ContactMessage = model('ContactMessage', contactMessageSchema);
export const GitHubSettings = model('GitHubSettings', githubSettingsSchema);
export const WebsiteSettings = model('WebsiteSettings', websiteSettingsSchema);
export const Resume = model('Resume', resumeSchema);
export const Media = model('Media', mediaSchema);

/** Fetch (or lazily create) a singleton document. */
export async function getSingleton(Model, defaults = {}) {
  return Model.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main', ...defaults } }, { new: true, upsert: true });
}
