import { z } from 'zod';
import { SKILL_CATEGORIES, SKILL_LEVELS, SOCIAL_PLATFORMS } from './models/index.js';

// Only http(s) links (or mailto for social links) - blocks javascript: and data: URLs.
const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^https?:\/\/[^\s]+$/i.test(v), 'Must be an http(s) URL');

const mediaUrl = z
  .string()
  .trim()
  .max(600)
  .refine((v) => v === '' || /^https?:\/\/[^\s]+$/i.test(v) || v.startsWith('/uploads/'), 'Must be an http(s) URL or an uploaded file');

const text = (max) => z.string().trim().max(max);
const list = (max, item = 100) => z.array(z.string().trim().min(1).max(item)).max(max);

export const idList = z.object({ ids: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1).max(500) });

export const profileSchema = z
  .object({
    name: text(100).min(1),
    title: text(120),
    roles: list(8, 80),
    secondaryTitle: text(120),
    tagline: text(300),
    shortBio: text(2000),
    aboutHeading: text(200),
    aboutBio: text(4000),
    interests: list(20, 80),
    developmentFocus: text(1000),
    location: text(120),
    email: z.union([z.literal(''), z.string().trim().email().max(200)]),
    phone: text(40),
    showPhone: z.boolean(),
    profileImage: mediaUrl,
    degree: text(120),
    institution: text(160),
    languages: list(10, 60),
  })
  .partial();

export const educationSchema = z.object({
  degree: text(140).min(1),
  institution: text(160).min(1),
  startDate: text(40).default(''),
  endDate: text(40).default(''),
  cgpa: text(40).default(''),
  marks: text(40).default(''),
  percentage: text(40).default(''),
  coursework: list(30, 80).default([]),
  description: text(2000).default(''),
});

export const skillSchema = z.object({
  name: text(60).min(1),
  category: z.enum(SKILL_CATEGORIES).default('Other'),
  level: z.enum(SKILL_LEVELS).default('Working Knowledge'),
  icon: text(60).default(''),
  description: text(400).default(''),
});

export const certificationSchema = z.object({
  kind: z.enum(['certificate', 'internship', 'achievement']).default('certificate'),
  title: text(200).min(1),
  organization: text(300).default(''),
  description: text(2000).default(''),
  date: text(40).default(''),
  file: mediaUrl.default(''),
  verificationUrl: httpUrl.default(''),
});

export const socialLinkSchema = z
  .object({
    platform: z.enum(SOCIAL_PLATFORMS),
    label: text(60).default(''),
    url: z
      .string()
      .trim()
      .max(500)
      .refine((v) => /^https?:\/\/[^\s]+$/i.test(v) || /^mailto:[^\s@]+@[^\s@]+$/i.test(v), 'Must be an http(s) URL or mailto: link'),
    enabled: z.boolean().default(true),
  });

export const projectSchema = z.object({
  title: text(140).min(1),
  summary: text(1500).default(''),
  category: text(80).default(''),
  year: text(10).default(''),
  technologies: list(30, 50).default([]),
  features: list(30, 300).default([]),
  githubUrl: httpUrl.default(''),
  liveUrl: httpUrl.default(''),
  mainImage: mediaUrl.default(''),
  relatedImages: z.array(mediaUrl).max(30).default([]),
  screenshots: z.array(mediaUrl).max(30).default([]),
  video: mediaUrl.default(''),
  videoPoster: mediaUrl.default(''),
  metric: z.object({ value: text(40).default(''), label: text(80).default('') }).default({}),
  caseStudy: z
    .object({
      overview: text(5000).default(''),
      challenges: text(5000).default(''),
      solutions: text(5000).default(''),
      results: text(5000).default(''),
    })
    .default({}),
  featured: z.boolean().default(false),
  visibility: z.enum(['public', 'hidden']).default('hidden'),
});

export const websiteSettingsSchema = z
  .object({
    title: text(120),
    metaDescription: text(320),
    favicon: mediaUrl,
    logo: mediaUrl,
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex colour'),
    defaultTheme: z.enum(['light', 'dark', 'system']),
    heroEyebrow: text(80),
    ctaPrimary: text(40),
    ctaSecondary: text(40),
    ctaContact: text(40),
    contactHeading: text(120),
    footerText: text(200),
    seo: z.object({ keywords: list(20, 60), ogImage: mediaUrl, canonicalUrl: httpUrl }).partial(),
    gaId: z.string().trim().max(30).regex(/^(|G-[A-Z0-9]+|UA-[0-9-]+)$/, 'Use a GA4 id like G-XXXXXXX'),
  })
  .partial();

export const githubSettingsSchema = z.object({
  username: z
    .string()
    .trim()
    .max(39)
    .regex(/^(|[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38})$/, 'Invalid GitHub username'),
});

export const contactSchema = z.object({
  name: text(100).min(2, 'Please enter your name'),
  email: z.string().trim().email('Please enter a valid email').max(200),
  subject: text(200).min(3, 'Please add a subject'),
  message: text(5000).min(10, 'Message is too short'),
  website: z.string().max(0).optional(), // honeypot - must stay empty
});

export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) });

export const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12, 'Use at least 12 characters').max(200),
});

export const accountSchema = z.object({ name: text(100).optional(), email: z.string().trim().toLowerCase().email().max(200).optional() });
