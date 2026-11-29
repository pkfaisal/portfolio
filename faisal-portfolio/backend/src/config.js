import 'dotenv/config';

const env = (k, d = '') => (process.env[k] ?? d).toString().trim();
const required = (k) => {
  const v = env(k);
  if (!v) throw new Error(`Missing required environment variable: ${k}`);
  return v;
};

const isProd = env('NODE_ENV') === 'production';

const clientUrls = env('CLIENT_URL')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

if (isProd && clientUrls.length === 0) {
  throw new Error('CLIENT_URL must be set in production (used for CORS and the sitemap).');
}
if (!isProd && clientUrls.length === 0) clientUrls.push('http://localhost:5173');

const jwtSecret = required('JWT_SECRET');
if (isProd && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production.');
}

export const config = {
  isProd,
  port: Number(env('PORT', '5000')),
  mongoUri: required('MONGO_URI'),
  jwtSecret,
  jwtExpires: env('JWT_EXPIRES', '8h'),
  clientUrls,
  siteUrl: clientUrls[0],
  admin: { email: env('ADMIN_EMAIL').toLowerCase(), password: env('ADMIN_PASSWORD') },
  cloudinary: {
    cloudName: env('CLOUDINARY_CLOUD_NAME'),
    apiKey: env('CLOUDINARY_API_KEY'),
    apiSecret: env('CLOUDINARY_API_SECRET'),
    enabled: Boolean(env('CLOUDINARY_CLOUD_NAME') && env('CLOUDINARY_API_KEY') && env('CLOUDINARY_API_SECRET')),
  },
  githubToken: env('GITHUB_TOKEN'),
  smtp: {
    host: env('SMTP_HOST'),
    port: Number(env('SMTP_PORT', '587')),
    user: env('SMTP_USER'),
    pass: env('SMTP_PASS'),
    from: env('SMTP_FROM'),
    notifyTo: env('NOTIFY_EMAIL') || env('ADMIN_EMAIL'),
    enabled: Boolean(env('SMTP_HOST') && env('SMTP_USER') && env('SMTP_PASS')),
  },
};
