import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { reminderService } from '../services/reminder.service.js';

/** HTTP layer for the authenticated user's reminders. */
export const reminderController = {
  list: asyncHandler(async (req, res) => {
    const reminders = await reminderService.list(req.user.id, req.valid.query);
    sendSuccess(res, { message: 'Reminders fetched', data: { reminders } });
  }),

  getById: asyncHandler(async (req, res) => {
    const reminder = await reminderService.getById(req.user.id, req.params.id);
    sendSuccess(res, { message: 'Reminder fetched', data: { reminder } });
  }),

  create: asyncHandler(async (req, res) => {
    const reminder = await reminderService.create(req.user.id, req.body, req);
    sendSuccess(res, {
      message: 'Reminder created',
      data: { reminder },
      statusCode: HTTP_STATUS.CREATED,
    });
  }),

  update: asyncHandler(async (req, res) => {
    const reminder = await reminderService.update(req.user.id, req.params.id, req.body, req);
    sendSuccess(res, { message: 'Reminder updated', data: { reminder } });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await reminderService.remove(req.user.id, req.params.id, req);
    sendSuccess(res, { message: result.message });
  }),
};
