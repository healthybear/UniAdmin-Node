/**
 * 推荐/发现路由
 *
 * 定义推荐和发现相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { authenticate } from '../../../shared/middlewares/auth';
import { ExploreController } from '../controllers/explore.controller';

/**
 * 创建推荐/发现路由
 * @param connection - 数据库连接
 */
export function createExploreRoutes(connection: Connection): Router {
  const router = Router();
  const exploreController = new ExploreController(connection);

  /**
   * @route   GET /api/v1/waisik/explore/feed
   * @desc    综合推荐流
   * @access  Public（登录后个性化）
   */
  router.get('/feed', asyncHandler(exploreController.getRecommendedFeed));

  /**
   * @route   GET /api/v1/waisik/explore/following
   * @desc    关注动态
   * @access  Private
   */
  router.get('/following', authenticate, asyncHandler(exploreController.getFollowingFeed));

  /**
   * @route   GET /api/v1/waisik/explore/nearby/records
   * @desc    附近笔记
   * @access  Public
   */
  router.get('/nearby/records', asyncHandler(exploreController.getNearbyRecords));

  /**
   * @route   GET /api/v1/waisik/explore/nearby/shops
   * @desc    附近店铺
   * @access  Public
   */
  router.get('/nearby/shops', asyncHandler(exploreController.getNearbyShops));

  /**
   * @route   GET /api/v1/waisik/explore/hot/records
   * @desc    热门笔记
   * @access  Public
   */
  router.get('/hot/records', asyncHandler(exploreController.getHotRecords));

  /**
   * @route   GET /api/v1/waisik/explore/hot/shops
   * @desc    热门店铺
   * @access  Public
   */
  router.get('/hot/shops', asyncHandler(exploreController.getHotShops));

  /**
   * @route   GET /api/v1/waisik/explore/latest
   * @desc    最新笔记
   * @access  Public
   */
  router.get('/latest', asyncHandler(exploreController.getLatestRecords));

  return router;
}
