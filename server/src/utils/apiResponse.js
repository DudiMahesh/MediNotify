import { HTTP_STATUS } from '../constants/httpStatus.js';

/**
 * Standard success envelope used by every endpoint:
 *   { success: true, message, data, meta? }
 *
 * Centralizing this guarantees a consistent response shape across the API
 * (the Angular client's ApiResponse<T> type mirrors it exactly).
 *
 * @param {import('express').Response} res
 * @param {object} params
 * @param {*} [params.data]        Payload.
 * @param {string} [params.message] Human-readable message.
 * @param {number} [params.statusCode] HTTP status (default 200).
 * @param {object} [params.meta]   Optional pagination metadata.
 */
export const sendSuccess = (
  res,
  { data = null, message = 'Success', statusCode = HTTP_STATUS.OK, meta } = {}
) => {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
};

/**
 * Build pagination metadata for list endpoints.
 */
export const buildPaginationMeta = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});
