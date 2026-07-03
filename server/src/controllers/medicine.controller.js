import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, buildPaginationMeta } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { medicineService } from '../services/medicine.service.js';

/** HTTP layer for the authenticated user's medicines. */
export const medicineController = {
  list: asyncHandler(async (req, res) => {
    const query = req.valid.query; // validated + coerced
    const { medicines, total } = await medicineService.list(req.user.id, query);
    sendSuccess(res, {
      message: 'Medicines fetched',
      data: { medicines },
      meta: buildPaginationMeta({ page: query.page, limit: query.limit, total }),
    });
  }),

  getById: asyncHandler(async (req, res) => {
    const medicine = await medicineService.getById(req.user.id, req.params.id);
    sendSuccess(res, { message: 'Medicine fetched', data: { medicine } });
  }),

  create: asyncHandler(async (req, res) => {
    const medicine = await medicineService.create(req.user.id, req.body, req);
    sendSuccess(res, {
      message: 'Medicine created',
      data: { medicine },
      statusCode: HTTP_STATUS.CREATED,
    });
  }),

  update: asyncHandler(async (req, res) => {
    const medicine = await medicineService.update(req.user.id, req.params.id, req.body, req);
    sendSuccess(res, { message: 'Medicine updated', data: { medicine } });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await medicineService.remove(req.user.id, req.params.id, req);
    sendSuccess(res, { message: result.message });
  }),
};
