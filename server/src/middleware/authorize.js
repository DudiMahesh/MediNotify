import { AppError } from '../utils/AppError.js';

/**
 * Role-Based Access Control (RBAC) middleware factory.
 *
 * Must run AFTER `authenticate` (which populates req.user). Allows the request
 * only if the user's role is in the allowed list.
 *
 * Usage:
 *   router.get('/admin/users', authenticate, authorize('ADMIN'), handler);
 */
export const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(AppError.unauthorized());
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(AppError.forbidden('You do not have permission to access this resource'));
  }
  next();
};
