/**
 * 点赞路由
 *
 * 定义点赞相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { LikeController } from '../controllers/like.controller';

/**
 * 创建点赞路由
 * @param connection - 数据库连接
 */
export function createLikeRoutes(connection: Connection): Router {
  const router = Router();
  const likeController = new LikeController(connection);

  /**
   * @route   POST /api/v1/waisik/likes
   * @desc    点赞
   * @access  Private
   */
  router.post('/', authenticate, asyncHandler(likeController.createLike));

  /**
   * @route   DELETE /api/v1/waisik/likes
   * @desc    取消点赞
   * @access  Private
   */
  router.delete('/', authenticate, asyncHandler(likeController.deleteLike));

  return router;
}
