/**
 * 关注路由
 *
 * 定义关注相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { FollowController } from '../controllers/follow.controller';

/**
 * 创建关注路由
 * @param connection - 数据库连接
 */
export function createFollowRoutes(connection: Connection): Router {
  const router = Router();
  const followController = new FollowController(connection);

  /**
   * @route   POST /api/v1/waisik/follows
   * @desc    关注用户
   * @access  Private
   */
  router.post('/', authenticate, asyncHandler(followController.followUser));

  /**
   * @route   DELETE /api/v1/waisik/follows
   * @desc    取消关注用户
   * @access  Private
   */
  router.delete('/', authenticate, asyncHandler(followController.unfollowUser));

  /**
   * @route   GET /api/v1/waisik/follows/followers
   * @desc    查询粉丝列表
   * @access  Public
   */
  router.get('/followers', asyncHandler(followController.getFollowers));

  /**
   * @route   GET /api/v1/waisik/follows/following
   * @desc    查询关注列表
   * @access  Public
   */
  router.get('/following', asyncHandler(followController.getFollowing));

  /**
   * @route   POST /api/v1/waisik/follows/batch-check
   * @desc    批量查询关注状态
   * @access  Private
   */
  router.post('/batch-check', authenticate, asyncHandler(followController.batchCheckFollowStatus));

  return router;
}
