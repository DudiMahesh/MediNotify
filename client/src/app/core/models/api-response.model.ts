/**
 * Shared API response contracts.
 *
 * The Express backend wraps every response in a consistent envelope:
 *   { success, message, data, meta? }
 * Mirroring it here gives us end-to-end type safety on the client.
 */

/** Standard success envelope returned by the API. */
export interface ApiResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

/** Standard error envelope returned by the API. */
export interface ApiErrorResponse {
  success: false;
  message: string;
  /** Optional field-level validation errors (e.g. from Zod). */
  errors?: Record<string, string[]>;
}

/** Pagination metadata attached to list endpoints. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
