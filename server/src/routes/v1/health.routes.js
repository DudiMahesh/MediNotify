import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { config } from '../../config/env.js';

const router = Router();

/**
 * GET /api/v1/health
 * Lightweight liveness probe. Used by uptime checks and to confirm the API
 * is reachable. Returns process uptime and environment.
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    sendSuccess(res, {
      message: 'MediNotify AI API is healthy',
      data: {
        status: 'ok',
        environment: config.env,
        uptime: Number(process.uptime().toFixed(2)),
        timestamp: new Date().toISOString(),
      },
    });
  })
);

export default router;
