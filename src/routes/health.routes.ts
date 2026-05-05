import { Router, Request, Response } from 'express';
import { databaseManager } from '../shared/database';
import { redisManager } from '../shared/redis';
import { successResponse } from '../shared/utils/response';
import { asyncHandler } from '../shared/utils/asyncHandler';

const router: Router = Router();

/**
 * @route   GET /health
 * @desc    健康检查
 * @access  Public
 */
router.get(
  '/',
  asyncHandler(async (_req: Request, res: Response) => {
    const health = {
      status: 'ok',
      timestamp: Date.now(),
      uptime: process.uptime(),
      database: await databaseManager.getHealthStatus(),
      redis: await redisManager.getHealthStatus(),
    };

    successResponse(res, health, 'Service is healthy');
  })
);

export default router;
