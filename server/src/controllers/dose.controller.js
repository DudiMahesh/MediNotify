import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { doseService } from '../services/dose.service.js';

/** HTTP layer for dose history + user responses. */
export const doseController = {
  list: asyncHandler(async (req, res) => {
    const doses = await doseService.list(req.user.id, req.valid.query);
    sendSuccess(res, { message: 'Doses fetched', data: { doses } });
  }),

  mark: asyncHandler(async (req, res) => {
    const dose = await doseService.mark(req.user.id, req.params.id, req.body.status, req);
    sendSuccess(res, { message: `Dose marked ${req.body.status.toLowerCase()}`, data: { dose } });
  }),

  snooze: asyncHandler(async (req, res) => {
    const dose = await doseService.snooze(req.user.id, req.params.id, req.body.minutes, req);
    sendSuccess(res, { message: 'Dose snoozed', data: { dose } });
  }),
};
