/**
 * 用户路由
 *
 * 定义用户信息相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { UserController } from '../controllers/user.controller';

/**
 * 创建用户路由
 * @param connection - 数据库连接
 */
export function createUserRoutes(connection: Connection): Router {
  const router = Router();
  const userController = new UserController(connection);

  /**
   * @route   GET /api/v1/waisik/users/:id
   * @desc    获取用户信息
   * @access  Public
   */
  router.get('/:id', asyncHandler(userController.getUserInfo));

  /**
   * @route   GET /api/v1/waisik/users/:id/explore-records
   * @desc    获取用户的探店笔记列表
   * @access  Public
   */
  router.get('/:id/explore-records', asyncHandler(userController.getUserExploreRecords));

  /**
   * @route   GET /api/v1/waisik/users/:id/favorites
   * @desc    获取用户的收藏列表
   * @access  Public
   */
  router.get('/:id/favorites', asyncHandler(userController.getUserFavorites));

  return router;
}
