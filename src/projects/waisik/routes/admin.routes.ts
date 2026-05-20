/**
 * 管理员路由
 *
 * 定义管理员操作相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { AdminController } from '../controllers/admin.controller';

/**
 * 创建管理员路由
 * @param connection - 数据库连接
 */
export function createAdminRoutes(connection: Connection): Router {
  const router = Router();
  const adminController = new AdminController(connection);

  /**
   * @route   POST /api/v1/waisik/admin/sync-indexes
   * @desc    同步数据库索引
   * @access  Public (应该添加管理员认证)
   */
  router.post('/sync-indexes', asyncHandler(adminController.syncIndexes));

  return router;
}
