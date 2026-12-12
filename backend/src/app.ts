import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import { assertAuthConfig } from './lib/auth';
import { sendError } from './lib/http';
import { v1Router } from './routes/v1';

export function createApp() {
  assertAuthConfig();

  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(compression());
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan('combined'));

  // Serve uploaded product & ad images
  app.use(
    '/uploads',
    express.static(path.resolve(__dirname, '..', 'uploads'), {
      maxAge: '30d',
      immutable: true,
    })
  );

  // General API rate limit (180 req/min per IP)
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a moment and try again.',
    },
  });

  app.get('/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      service: 'bellaryonline-api',
      version: 'v1',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1', apiLimiter, v1Router);

  app.use((_req, res) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: 'The requested API endpoint does not exist.',
    });
  });

  app.use(sendError);

  return app;
}
