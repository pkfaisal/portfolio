// Creates or resets the admin login from ADMIN_EMAIL / ADMIN_PASSWORD in .env.
// Usage: npm run reset-admin
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { Admin } from '../models/index.js';

const { email, password } = config.admin;
if (!email || !password || password.length < 12) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) in backend/.env first.');
  process.exit(1);
}
await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 15000 });
const passwordHash = await bcrypt.hash(password, 12);
const existing = await Admin.findOne().sort({ createdAt: 1 });
if (existing) {
  existing.email = email.toLowerCase();
  existing.passwordHash = passwordHash;
  existing.tokenVersion = (existing.tokenVersion || 0) + 1; // signs out old sessions
  await existing.save();
  console.log(`Admin updated. Sign in with ${existing.email} and the ADMIN_PASSWORD from .env`);
} else {
  await Admin.create({ email, name: 'Admin', passwordHash });
  console.log(`Admin created. Sign in with ${email}`);
}
await mongoose.disconnect();
