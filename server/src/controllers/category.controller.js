import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { categoryService } from '../services/category.service.js';

/** HTTP layer for medicine categories (read: any user, write: admin). */
export const categoryController = {
  list: asyncHandler(async (_req, res) => {
    const categories = await categoryService.list();
    sendSuccess(res, { message: 'Categories fetched', data: { categories } });
  }),

  create: asyncHandler(async (req, res) => {
    const category = await categoryService.create(req.body, req);
    sendSuccess(res, {
      message: 'Category created',
      data: { category },
      statusCode: HTTP_STATUS.CREATED,
    });
  }),

  update: asyncHandler(async (req, res) => {
    const category = await categoryService.update(req.params.id, req.body, req);
    sendSuccess(res, { message: 'Category updated', data: { category } });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await categoryService.remove(req.params.id, req);
    sendSuccess(res, { message: result.message });
  }),
};
