import fs from 'node:fs/promises';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { HttpError } from './errors.js';

const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export function createUpload(uploadsDir) {
  return multer({
    storage: multer.diskStorage({
      destination: uploadsDir,
      filename: (req, file, cb) => cb(null, randomUUID() + EXTENSIONS[file.mimetype]),
    }),
    fileFilter: (req, file, cb) => {
      if (EXTENSIONS[file.mimetype]) cb(null, true);
      else cb(new HttpError(400, 'Photo must be a JPEG, PNG or WebP image'));
    },
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  });
}

export const discardUpload = (file) => file ? fs.unlink(file.path).catch(() => {}) : null;
