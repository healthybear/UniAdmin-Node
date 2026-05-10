/**
 * 收藏路由
 *
 * 定义收藏相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { FavoriteController } from '../controllers/favorite.controller';

/**
 * 创建收藏路由
 * @param connection - 数据库连接
 */
export function createFavoriteRoutes(connection: Connection): Router {
  const router = Router();
  const favoriteController = new FavoriteController(connection);

  /**
   * @route   GET /api/v1/waisik/favorites
   * @desc    获取收藏列表
   * @access  Private
   */
  router.get('/', authenticate, asyncHandler(favoriteController.getFavoriteList));

  /**
   * @route   POST /api/v1/waisik/favorites
   * @desc    收藏店铺
   * @access  Private
   */
  router.post('/', authenticate, asyncHandler(favoriteController.createFavorite));

  /**
   * @route   DELETE /api/v1/waisik/favorites/:shopId
   * @desc    取消收藏
   * @access  Private
   */
  router.delete('/:shopId', authenticate, asyncHandler(favoriteController.deleteFavorite));

  return router;
}
