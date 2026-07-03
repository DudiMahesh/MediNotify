import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';

/**
 * Shared JSON response for throttled requests (matches our error envelope).
 */
const limitHandler = (_req, res) =>
  res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
    success: false,
    message: 'Too many requests, please try again later.',
  });

/**
 * Global limiter applied to the whole API — a coarse abuse guard.
 */
export const globalRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitHandler,
});

/**
 * Strict limiter for authentication endpoints (login, register, reset) to
 * slow brute-force attacks. Mounted on auth routes in Step 7.
 */
export const authRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.authMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitHandler,
});
