import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { userService } from '../services/user.service.js';

/** Thin HTTP layer for the authenticated user's own profile. */
export const userController = {
  getProfile: asyncHandler(async (req, res) => {
    const user = await userService.getProfile(req.user.id);
    sendSuccess(res, { message: 'Profile fetched', data: { user } });
  }),

  updateProfile: asyncHandler(async (req, res) => {
    const user = await userService.updateProfile(req.user.id, req.body, req);
    sendSuccess(res, { message: 'Profile updated', data: { user } });
  }),

  changePassword: asyncHandler(async (req, res) => {
    const result = await userService.changePassword(req.user.id, req.body, req);
    sendSuccess(res, { message: result.message });
  }),

  uploadAvatar: asyncHandler(async (req, res) => {
    const user = await userService.updateAvatar(req.user.id, req.file.buffer, req);
    sendSuccess(res, { message: 'Profile image updated', data: { user } });
  }),

  removeAvatar: asyncHandler(async (req, res) => {
    const user = await userService.removeAvatar(req.user.id, req);
    sendSuccess(res, { message: 'Profile image removed', data: { user } });
  }),

  deleteAccount: asyncHandler(async (req, res) => {
    const result = await userService.deleteAccount(req.user.id, req);
    sendSuccess(res, { message: result.message });
  }),
};
