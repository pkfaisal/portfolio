import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { Admin } from '../models/index.js';

export const asyncH = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const validate = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Validation failed', errors: parsed.error.flatten().fieldErrors });
  }
  req.body = parsed.data;
  return next();
};

export const validId = (param = 'id') => (req, res, next) =>
  mongoose.isValidObjectId(req.params[param]) ? next() : res.status(400).json({ message: 'Invalid id' });

/** Verifies the Bearer JWT and that the admin still exists with a matching tokenVersion. */
export const requireAdmin = asyncH(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Authentication required' });
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Session expired. Please sign in again.' });
  }
  const admin = await Admin.findById(payload.sub).lean();
  if (!admin || admin.tokenVersion !== payload.v) return res.status(401).json({ message: 'Session expired. Please sign in again.' });
  req.admin = admin;
  return next();
});

export const signToken = (admin) =>
  jwt.sign({ sub: String(admin._id), v: admin.tokenVersion }, config.jwtSecret, { algorithm: 'HS256', expiresIn: config.jwtExpires });

const limiter = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: { message } });

export const apiLimiter = limiter(60 * 1000, 300, 'Too many requests, please slow down.');
export const loginLimiter = limiter(15 * 60 * 1000, 10, 'Too many login attempts. Try again in 15 minutes.');
export const contactLimiter = limiter(60 * 60 * 1000, 5, 'You have sent several messages recently. Please try again later.');
export const uploadLimiter = limiter(10 * 60 * 1000, 100, 'Too many uploads. Try again shortly.');

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err?.name === 'MulterError') return res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : err.message });
  if (err?.name === 'ValidationError') return res.status(400).json({ message: 'Validation failed', errors: Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, [v.message]])) });
  if (err?.code === 11000) return res.status(409).json({ message: 'A record with that value already exists' });
  if (err?.message === 'Not allowed by CORS') return res.status(403).json({ message: 'Origin not allowed' });
  console.error(err); // eslint-disable-line no-console
  return res.status(500).json({ message: config.isProd ? 'Something went wrong' : err.message });
}
