/**
 * Generic request-validation middleware backed by Zod.
 *
 * Pass any subset of { body, query, params } schemas. Each is parsed; on
 * failure the ZodError propagates to the central error handler (→ 422 with
 * field-level messages). Validated values are exposed on `req.valid`.
 *
 * NOTE: In Express 5 `req.query` is a read-only getter, so we never reassign
 * it — controllers read parsed/coerced query values from `req.valid.query`.
 * `req.body` IS writable, so we replace it with the parsed (typed) version.
 *
 * Usage:
 *   router.post('/', validate({ body: loginSchema }), controller.login);
 */
export const validate = (schemas = {}) => (req, _res, next) => {
  try {
    const valid = {};
    if (schemas.body) {
      valid.body = schemas.body.parse(req.body);
      req.body = valid.body;
    }
    if (schemas.query) {
      valid.query = schemas.query.parse(req.query);
    }
    if (schemas.params) {
      valid.params = schemas.params.parse(req.params);
    }
    req.valid = valid;
    next();
  } catch (err) {
    next(err); // ZodError → handled centrally
  }
};
