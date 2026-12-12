import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireRole } from '../../lib/auth';
import { HttpError } from '../../lib/http';

export const uploadsRouter = Router();

const UPLOADS_DIR = path.resolve(__dirname, '..', '..', '..', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

const maxMb = Math.max(1, Number(process.env.UPLOAD_MAX_MB || 5));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = MIME_TO_EXT[file.mimetype] || 'bin';
    const rand = crypto.randomBytes(6).toString('hex');
    cb(null, `${Date.now()}-${rand}.${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: maxMb * 1024 * 1024,
    files: 8,
  },
  fileFilter: (_req, file, cb) => {
    if (!MIME_TO_EXT[file.mimetype]) {
      cb(
        new HttpError(
          400,
          'INVALID_FILE_TYPE',
          'Only JPEG, PNG, WebP, and AVIF images are allowed.'
        )
      );
      return;
    }
    cb(null, true);
  },
});

uploadsRouter.post(
  '/admin/uploads',
  requireAuth,
  requireRole('ADMIN', 'STAFF'),
  upload.array('files', 8),
  (req, res) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) {
      throw new HttpError(400, 'NO_FILES', 'Please choose at least one image to upload.');
    }
    const urls = files.map((f) => `/uploads/${f.filename}`);
    res.status(201).json({ urls });
  }
);
