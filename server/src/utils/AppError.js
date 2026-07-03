import { HTTP_STATUS } from '../constants/httpStatus.js';

/**
 * AppError — the single error type for all *expected* (operational) errors.
 *
 * Operational errors are predictable problems we choose to surface to the
 * client with a specific status and message (e.g. "Email already in use").
 * The central error handler trusts `isOperational` errors and forwards their
 * message; anything else is treated as an unexpected bug and hidden in prod.
 *
 * Static factory helpers keep call sites terse and consistent:
 *   throw AppError.notFound('Medicine not found');
 *   throw AppError.unauthorized();
 */
export class AppError extends Error {
  /**
   * @param {string} message  Human-readable, client-safe message.
   * @param {number} statusCode  HTTP status code.
   * @param {object} [options]
   * @param {Record<string,string[]>} [options.errors]  Field-level validation errors.
   */
  constructor(message, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, options = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
    this.errors = options.errors;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message = 'Bad request', errors) {
    return new AppError(message, HTTP_STATUS.BAD_REQUEST, { errors });
  }

  static unauthorized(message = 'Authentication required') {
    return new AppError(message, HTTP_STATUS.UNAUTHORIZED);
  }

  static forbidden(message = 'You do not have permission to perform this action') {
    return new AppError(message, HTTP_STATUS.FORBIDDEN);
  }

  static notFound(message = 'Resource not found') {
    return new AppError(message, HTTP_STATUS.NOT_FOUND);
  }

  static conflict(message = 'Resource already exists') {
    return new AppError(message, HTTP_STATUS.CONFLICT);
  }

  static validation(message = 'Validation failed', errors) {
    return new AppError(message, HTTP_STATUS.UNPROCESSABLE_ENTITY, { errors });
  }

  static tooManyRequests(message = 'Too many requests, please try again later') {
    return new AppError(message, HTTP_STATUS.TOO_MANY_REQUESTS);
  }
}
