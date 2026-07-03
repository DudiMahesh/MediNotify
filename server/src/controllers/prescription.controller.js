import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, buildPaginationMeta } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { prescriptionService } from '../services/prescription.service.js';

/** HTTP layer for the authenticated user's prescriptions. */
export const prescriptionController = {
  list: asyncHandler(async (req, res) => {
    const query = req.valid.query;
    const { prescriptions, total, page, limit } = await prescriptionService.list(
      req.user.id,
      query
    );
    sendSuccess(res, {
      message: 'Prescriptions fetched',
      data: { prescriptions },
      meta: buildPaginationMeta({ page, limit, total }),
    });
  }),

  getById: asyncHandler(async (req, res) => {
    const prescription = await prescriptionService.getById(req.user.id, req.params.id);
    sendSuccess(res, { message: 'Prescription fetched', data: { prescription } });
  }),

  create: asyncHandler(async (req, res) => {
    const prescription = await prescriptionService.create(req.user.id, req.body, req.file.buffer, req);
    sendSuccess(res, {
      message: 'Prescription uploaded',
      data: { prescription },
      statusCode: HTTP_STATUS.CREATED,
    });
  }),

  update: asyncHandler(async (req, res) => {
    // Image is optional on update; req.file may be undefined.
    const prescription = await prescriptionService.update(
      req.user.id,
      req.params.id,
      req.body,
      req.file?.buffer,
      req
    );
    sendSuccess(res, { message: 'Prescription updated', data: { prescription } });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await prescriptionService.remove(req.user.id, req.params.id, req);
    sendSuccess(res, { message: result.message });
  }),
};
