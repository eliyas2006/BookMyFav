import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'NotFoundError',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode =
    Number.isInteger(err?.statusCode) && err.statusCode >= 400
      ? err.statusCode
      : Number.isInteger(err?.status) && err.status >= 400
        ? err.status
        : 500;

  const isServerError = statusCode >= 500;
  const message =
    isServerError && env.isProduction
      ? 'Internal server error'
      : err?.message || 'Unexpected error';

  if (isServerError) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  const payload = {
    error: err?.name || (isServerError ? 'InternalServerError' : 'RequestError'),
    message,
  };

  if (!env.isProduction && err?.stack) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}
