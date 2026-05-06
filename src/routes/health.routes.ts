/**
 * 健康检查路由
 *
 * 提供服务健康状态检查接口
 * 包括数据库和 Redis 连接状态
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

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
