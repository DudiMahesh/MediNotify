/**
 * asyncHandler — wraps an async route handler so any rejected promise is
 * forwarded to Express's error-handling middleware via next().
 *
 * Express 5 forwards async rejections automatically, but wrapping keeps the
 * intent explicit and remains correct if handlers are reused elsewhere.
 *
 * Usage:
 *   router.get('/', asyncHandler(async (req, res) => { ... }));
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
