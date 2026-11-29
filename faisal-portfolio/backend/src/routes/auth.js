import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Admin } from '../models/index.js';
import { asyncH, loginLimiter, requireAdmin, signToken, validate } from '../middleware/index.js';
import { accountSchema, loginSchema, passwordSchema } from '../schemas.js';

const router = Router();
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12); // keeps timing similar for unknown emails
const safe = (a) => ({ id: String(a._id), email: a.email, name: a.name });

router.post('/login', loginLimiter, validate(loginSchema), asyncH(async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, admin?.passwordHash || DUMMY_HASH);
  if (!admin || !ok) return res.status(401).json({ message: 'Invalid email or password' });
  return res.json({ token: signToken(admin), admin: safe(admin) });
}));

router.get('/me', requireAdmin, (req, res) => res.json({ admin: safe(req.admin) }));

router.put('/me', requireAdmin, validate(accountSchema), asyncH(async (req, res) => {
  const admin = await Admin.findByIdAndUpdate(req.admin._id, req.body, { new: true, runValidators: true });
  res.json({ admin: safe(admin) });
}));

router.post('/password', requireAdmin, validate(passwordSchema), asyncH(async (req, res) => {
  const admin = await Admin.findById(req.admin._id).select('+passwordHash');
  if (!(await bcrypt.compare(req.body.currentPassword, admin.passwordHash))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  admin.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  admin.tokenVersion += 1; // signs out every other session
  await admin.save();
  return res.json({ token: signToken(admin), message: 'Password updated' });
}));

router.post('/logout', requireAdmin, asyncH(async (req, res) => {
  await Admin.updateOne({ _id: req.admin._id }, { $inc: { tokenVersion: 1 } });
  res.json({ ok: true });
}));

export default router;
