import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { notificationService } from '../services/notification.service.js';

/** HTTP layer for the authenticated user's notification feed. */
export const notificationController = {
  list: asyncHandler(async (req, res) => {
    const { notifications, meta } = await notificationService.list(req.user.id, req.valid.query);
    sendSuccess(res, { message: 'Notifications fetched', data: { notifications }, meta });
  }),

  unreadCount: asyncHandler(async (req, res) => {
    const { count } = await notificationService.unreadCount(req.user.id);
    sendSuccess(res, { message: 'Unread count fetched', data: { count } });
  }),

  markRead: asyncHandler(async (req, res) => {
    const notification = await notificationService.markRead(req.user.id, req.params.id);
    sendSuccess(res, { message: 'Notification marked read', data: { notification } });
  }),

  markAllRead: asyncHandler(async (req, res) => {
    const { updated } = await notificationService.markAllRead(req.user.id);
    sendSuccess(res, { message: 'All notifications marked read', data: { updated } });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await notificationService.remove(req.user.id, req.params.id);
    sendSuccess(res, { message: result.message });
  }),
};
