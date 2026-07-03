import { z } from 'zod';

/** List query: pagination + optional unread filter. */
export const listNotificationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  unreadOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export const notificationIdParamSchema = z.object({
  id: z.string().min(1, 'Invalid notification id'),
});
