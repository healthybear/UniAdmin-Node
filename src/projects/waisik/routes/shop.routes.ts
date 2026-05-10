/**
 * 店铺路由
 *
 * 定义店铺相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { ShopController } from '../controllers/shop.controller';

/**
 * 创建店铺路由
 * @param connection - 数据库连接
 */
export function createShopRoutes(connection: Connection): Router {
  const router = Router();
  const shopController = new ShopController(connection);

  /**
   * @route   GET /api/v1/waisik/shops
   * @desc    获取店铺列表
   * @access  Public
   */
  router.get('/', asyncHandler(shopController.getShopList));

  /**
   * @route   GET /api/v1/waisik/shops/:id
   * @desc    获取店铺详情
   * @access  Public
   */
  router.get('/:id', asyncHandler(shopController.getShopDetail));

  /**
   * @route   POST /api/v1/waisik/shops
   * @desc    创建店铺
   * @access  Private
   */
  router.post('/', authenticate, asyncHandler(shopController.createShop));

  /**
   * @route   PUT /api/v1/waisik/shops/:id
   * @desc    更新店铺
   * @access  Private
   */
  router.put('/:id', authenticate, asyncHandler(shopController.updateShop));

  /**
   * @route   DELETE /api/v1/waisik/shops/:id
   * @desc    删除店铺
   * @access  Private
   */
  router.delete('/:id', authenticate, asyncHandler(shopController.deleteShop));

  return router;
}
