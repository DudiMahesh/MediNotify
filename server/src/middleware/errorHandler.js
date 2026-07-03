import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { logger } from '../config/logger.js';
import { config } from '../config/env.js';

/**
 * 404 handler — reached when no route matched. Forwards a NotFound AppError
 * to the central error handler. (Express 5 dislikes wildcard string paths,
 * so we use a catch-all middleware instead of app.all('*').)
 */
export const notFoundHandler = (req, _res, next) => {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

/**
 * Central error handler — the LAST middleware. Every error in the app funnels
 * here so responses are consistent and stack traces never leak in production.
 *
 * Handles:
 *  - AppError (operational)            → its own status + message
 *  - ZodError (validation)             → 422 with field-level errors
 *  - Prisma known errors (by code)     → friendly conflict/not-found messages
 *  - Everything else (programmer bugs) → 500, generic message in prod
 */
// eslint-disable-next-line no-unused-vars -- Express needs the 4-arg signature
export const errorHandler = (err, req, res, _next) => {
  let statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let message = 'Something went wrong';
  let errors;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = HTTP_STATUS.UNPROCESSABLE_ENTITY;
    message = 'Validation failed';
    errors = flattenZodError(err);
  } else if (err?.code && typeof err.code === 'string' && err.code.startsWith('P')) {
    // Prisma error codes start with "P" (e.g. P2002 unique, P2025 not found).
    ({ statusCode, message } = mapPrismaError(err));
  }

  // Log server errors with full detail; client errors at a lower level.
  const logPayload = { err, statusCode, path: req.originalUrl, method: req.method };
  if (statusCode >= 500) {
    logger.error(logPayload, 'Unhandled server error');
  } else {
    logger.warn(logPayload, message);
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  // Expose stack only outside production to aid debugging.
  if (!config.isProd && err?.stack) body.stack = err.stack;

  res.status(statusCode).json(body);
};

/** Convert a ZodError into { field: [messages] }. */
function flattenZodError(err) {
  const out = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

/** Map common Prisma error codes to user-friendly responses. */
function mapPrismaError(err) {
  switch (err.code) {
    case 'P2002': // Unique constraint failed
      return {
        statusCode: HTTP_STATUS.CONFLICT,
        message: `A record with this ${err.meta?.target ?? 'value'} already exists`,
      };
    case 'P2025': // Record not found
      return { statusCode: HTTP_STATUS.NOT_FOUND, message: 'Record not found' };
    default:
      return {
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: 'Database error',
      };
  }
}
