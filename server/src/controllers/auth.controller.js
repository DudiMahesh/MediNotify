import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { authService } from '../services/auth.service.js';
import { setRefreshCookie, clearRefreshCookie, REFRESH_COOKIE } from '../utils/cookies.js';

/**
 * Thin HTTP layer for auth. Controllers only translate between HTTP and the
 * service layer: read input, call the service, set cookies, shape the response.
 * No business logic lives here.
 */
export const authController = {
  register: asyncHandler(async (req, res) => {
    const { user, accessToken, refreshToken, remember } = await authService.register(req.body, req);
    setRefreshCookie(res, refreshToken, remember);
    sendSuccess(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Registration successful',
      data: { user, accessToken },
    });
  }),

  login: asyncHandler(async (req, res) => {
    const { user, accessToken, refreshToken, remember } = await authService.login(req.body, req);
    setRefreshCookie(res, refreshToken, remember);
    sendSuccess(res, { message: 'Login successful', data: { user, accessToken } });
  }),

  refresh: asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    const { user, accessToken } = await authService.refresh(token);
    sendSuccess(res, { message: 'Token refreshed', data: { user, accessToken } });
  }),

  logout: asyncHandler(async (_req, res) => {
    clearRefreshCookie(res);
    sendSuccess(res, { message: 'Logged out successfully' });
  }),

  forgotPassword: asyncHandler(async (req, res) => {
    const result = await authService.forgotPassword(req.body.email, req);
    sendSuccess(res, { message: result.message, data: result.devResetUrl ? { devResetUrl: result.devResetUrl } : null });
  }),

  resetPassword: asyncHandler(async (req, res) => {
    const result = await authService.resetPassword(req.body.token, req.body.password, req);
    sendSuccess(res, { message: result.message });
  }),

  me: asyncHandler(async (req, res) => {
    const user = await authService.getMe(req.user.id);
    sendSuccess(res, { message: 'Current user', data: { user } });
  }),
};
