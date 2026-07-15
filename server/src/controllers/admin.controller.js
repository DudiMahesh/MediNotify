import { adminService } from '../services/admin.service.js';
import { sendSuccess, buildPaginationMeta } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const adminController = {
  getSystemStats: asyncHandler(async (req, res) => {
    const stats = await adminService.getSystemStats();
    return sendSuccess(res, { data: stats, message: 'System stats retrieved' });
  }),

  listUsers: asyncHandler(async (req, res) => {
    const { users, total } = await adminService.listUsers(req.query);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    return sendSuccess(res, {
      data: { users },
      meta: buildPaginationMeta({ page, limit, total }),
      message: 'Users retrieved successfully'
    });
  }),

  updateUserStatus: asyncHandler(async (req, res) => {
    const { status } = req.body;
    const user = await adminService.updateUserStatus(req.params.id, status);
    return sendSuccess(res, { data: { user }, message: 'User status updated successfully' });
  }),

  deleteUser: asyncHandler(async (req, res) => {
    await adminService.deleteUser(req.params.id);
    return sendSuccess(res, { data: null, message: 'User deleted successfully' });
  }),

  listCategories: asyncHandler(async (req, res) => {
    const categories = await adminService.listCategories();
    return sendSuccess(res, { data: { categories }, message: 'Categories retrieved' });
  }),

  listReports: asyncHandler(async (req, res) => {
    const reports = await adminService.listReports();
    return sendSuccess(res, { data: { reports }, message: 'Reports retrieved' });
  })
};

