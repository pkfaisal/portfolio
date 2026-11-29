import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import { config } from '../config.js';
import { HttpError } from '../middleware/index.js';

export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');

if (config.cloudinary.enabled) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

export const KINDS = {
  image: { mimes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'], max: 8 * 1024 * 1024 },
  video: { mimes: ['video/mp4', 'video/webm'], max: 50 * 1024 * 1024 },
  pdf: { mimes: ['application/pdf'], max: 10 * 1024 * 1024 },
};
export const MAX_UPLOAD = Math.max(...Object.values(KINDS).map((k) => k.max));

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'application/pdf': 'pdf' };

/** Check the real file signature, not just the client-supplied mime type. */
function sniff(buf) {
  const h = (n) => buf.subarray(0, n);
  if (h(3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (h(8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (h(4).toString() === 'GIF8') return 'image/gif';
  if (h(4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (buf.subarray(4, 12).toString() === 'ftypavif') return 'image/avif';
  if (h(4).toString() === '%PDF') return 'application/pdf';
  if (buf.subarray(4, 8).toString() === 'ftyp') return 'video/mp4';
  if (h(4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return 'video/webm';
  return null;
}

export function validateFile(file, kind) {
  const rule = KINDS[kind];
  if (!rule) throw new HttpError(400, 'Unknown upload kind');
  if (!file) throw new HttpError(400, 'No file uploaded');
  if (file.size > rule.max) throw new HttpError(413, `File too large (max ${Math.round(rule.max / 1048576)} MB for ${kind})`);
  const real = sniff(file.buffer);
  if (!real || !rule.mimes.includes(real)) throw new HttpError(415, `Unsupported file. Allowed: ${rule.mimes.map((m) => m.split('/')[1]).join(', ')}`);
  return real;
}

export async function storeFile(file, kind) {
  const mime = validateFile(file, kind);
  if (config.cloudinary.enabled) {
    const resource_type = kind === 'video' ? 'video' : kind === 'pdf' ? 'raw' : 'image';
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: 'faisal-portfolio', resource_type, use_filename: false, unique_filename: true }, (err, r) => (err ? reject(err) : resolve(r)))
        .end(file.buffer);
    });
    return { url: result.secure_url, publicId: result.public_id, storage: 'cloudinary', kind, mime, size: file.size };
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomBytes(12).toString('hex')}.${EXT[mime]}`; // never trust the client filename
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `/uploads/${name}`, publicId: name, storage: 'local', kind, mime, size: file.size };
}

export async function removeFile({ storage, publicId, kind }) {
  try {
    if (storage === 'cloudinary' && config.cloudinary.enabled) {
      await cloudinary.uploader.destroy(publicId, { resource_type: kind === 'video' ? 'video' : kind === 'pdf' ? 'raw' : 'image' });
    } else if (storage === 'local' && /^[a-f0-9]+\.[a-z0-9]+$/.test(publicId)) {
      await fs.unlink(path.join(UPLOAD_DIR, publicId));
    }
  } catch (e) {
    console.warn('Could not remove stored file:', e.message); // eslint-disable-line no-console
  }
}
