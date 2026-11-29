import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { Admin } from './models/index.js';
import { apiLimiter, errorHandler } from './middleware/index.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import publicRoutes, { sitemap } from './routes/public.js';
import { UPLOAD_DIR } from './utils/storage.js';

const app = express();
app.set('trust proxy', 1); // Render sits behind a proxy; needed for correct rate-limit IPs
app.disable('x-powered-by');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })); // uploads are loaded from the Vercel origin
app.use(compression());
app.use(
  cors({
    origin(origin, cb) {
      // no Origin header = same-origin / curl / server-to-server
      if (!origin || config.clientUrls.includes(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiLimiter);

// Local-disk uploads (only used when Cloudinary is not configured)
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false, dotfiles: 'deny', setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff') }));

app.get('/health', (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));
app.get('/sitemap.xml', sitemap);
app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));
app.use(errorHandler);

async function bootstrapAdmin() {
  if ((await Admin.countDocuments()) > 0) return;
  const { email, password } = config.admin;
  if (!email || password.length < 12) {
    console.warn('No admin exists. Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ chars) and restart to create one.'); // eslint-disable-line no-console
    return;
  }
  await Admin.create({ email, name: 'Admin', passwordHash: await bcrypt.hash(password, 12) });
  console.log(`Admin account created for ${email}`); // eslint-disable-line no-console
}

async function start() {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 15000 });
  await bootstrapAdmin();
  app.listen(config.port, () => console.log(`API listening on :${config.port} (${config.isProd ? 'production' : 'development'})`)); // eslint-disable-line no-console
}

start().catch((e) => {
  console.error('Failed to start:', e.message); // eslint-disable-line no-console
  process.exit(1);
});
