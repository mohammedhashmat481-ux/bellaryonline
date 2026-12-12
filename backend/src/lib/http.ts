import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError } from 'zod';

export function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
}

export class HttpError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function sendError(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: err.issues[0]?.message || 'Validation failed.',
      issues: err.issues,
    });
    return;
  }

  // Handle Prisma unique constraint errors cleanly
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === 'P2002'
  ) {
    const target = (err as { meta?: { target?: string[] } }).meta?.target?.join(', ') || 'field';
    res.status(409).json({
      error: 'DUPLICATE_ENTRY',
      message: `A record with this ${target} already exists.`,
    });
    return;
  }

  // Handle multer file errors
  if (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    (err as { name?: string }).name === 'MulterError'
  ) {
    res.status(400).json({
      error: 'UPLOAD_ERROR',
      message: (err as { message?: string }).message || 'File upload failed.',
    });
    return;
  }

  console.error('[API Error]', err);
  res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: 'Something went wrong on the server. Please try again.',
  });
}
