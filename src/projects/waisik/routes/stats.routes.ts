/**
 * 统计分析路由
 *
 * 定义统计分析相关的 API 路由
 */

import { Router } from 'express';
import { Connection } from 'mongoose';
import { asyncHandler } from '../../../shared/utils/asyncHandler';
import { StatsController } from '../controllers/stats.controller';
import { authenticate } from '../../../shared/auth/middlewares/authenticate';

/**
 * 创建统计分析路由
 * @param connection - 数据库连接
 */
export function createStatsRoutes(connection: Connection): Router {
  const router = Router();
  const statsController = new StatsController(connection);

  // ============ 个人统计 ============

  /**
   * @route   GET /api/v1/waisik/stats/user/overview
   * @desc    获取个人探店概览
   * @access  Private
   */
  router.get('/user/overview', authenticate, asyncHandler(statsController.getUserOverview));

  /**
   * @route   GET /api/v1/waisik/stats/user/trend
   * @desc    获取个人探店趋势
   * @access  Private
   */
  router.get('/user/trend', authenticate, asyncHandler(statsController.getUserTrend));

  /**
   * @route   GET /api/v1/waisik/stats/user/category
   * @desc    获取个人分类偏好
   * @access  Private
   */
  router.get('/user/category', authenticate, asyncHandler(statsController.getUserCategory));

  /**
   * @route   GET /api/v1/waisik/stats/user/price
   * @desc    获取个人消费分析
   * @access  Private
   */
  router.get('/user/price', authenticate, asyncHandler(statsController.getUserPrice));

  /**
   * @route   GET /api/v1/waisik/stats/user/rating
   * @desc    获取个人评分分布
   * @access  Private
   */
  router.get('/user/rating', authenticate, asyncHandler(statsController.getUserRating));

  /**
   * @route   GET /api/v1/waisik/stats/user/top-shops
   * @desc    获取个人热门店铺 Top 10
   * @access  Private
   */
  router.get('/user/top-shops', authenticate, asyncHandler(statsController.getUserTopShops));

  /**
   * @route   GET /api/v1/waisik/stats/user/geo-heatmap
   * @desc    获取个人地图热力图
   * @access  Private
   */
  router.get('/user/geo-heatmap', authenticate, asyncHandler(statsController.getUserGeoHeatmap));

  /**
   * @route   GET /api/v1/waisik/stats/user/time-heatmap
   * @desc    获取个人时间热力图
   * @access  Private
   */
  router.get('/user/time-heatmap', authenticate, asyncHandler(statsController.getUserTimeHeatmap));

  /**
   * @route   GET /api/v1/waisik/stats/user/tags
   * @desc    获取个人标签云
   * @access  Private
   */
  router.get('/user/tags', authenticate, asyncHandler(statsController.getUserTags));

  // ============ 平台统计 ============

  /**
   * @route   GET /api/v1/waisik/stats/platform/overview
   * @desc    获取平台概览
   * @access  Public
   */
  router.get('/platform/overview', asyncHandler(statsController.getPlatformOverview));

  /**
   * @route   GET /api/v1/waisik/stats/platform/growth
   * @desc    获取平台增长趋势
   * @access  Public
   */
  router.get('/platform/growth', asyncHandler(statsController.getPlatformGrowth));

  /**
   * @route   GET /api/v1/waisik/stats/platform/categories
   * @desc    获取热门分类排行
   * @access  Public
   */
  router.get('/platform/categories', asyncHandler(statsController.getPlatformCategories));

  /**
   * @route   GET /api/v1/waisik/stats/platform/shops
   * @desc    获取热门店铺排行
   * @access  Public
   */
  router.get('/platform/shops', asyncHandler(statsController.getPlatformShops));

  /**
   * @route   GET /api/v1/waisik/stats/platform/records
   * @desc    获取热门笔记排行
   * @access  Public
   */
  router.get('/platform/records', asyncHandler(statsController.getPlatformRecords));

  /**
   * @route   GET /api/v1/waisik/stats/platform/users
   * @desc    获取活跃用户排行
   * @access  Public
   */
  router.get('/platform/users', asyncHandler(statsController.getPlatformUsers));

  // ============ 店铺统计 ============

  /**
   * @route   GET /api/v1/waisik/stats/shop/:shopId/overview
   * @desc    获取店铺统计概览
   * @access  Public
   */
  router.get('/shop/:shopId/overview', asyncHandler(statsController.getShopOverview));

  /**
   * @route   GET /api/v1/waisik/stats/shop/:shopId/trend
   * @desc    获取店铺趋势数据
   * @access  Public
   */
  router.get('/shop/:shopId/trend', asyncHandler(statsController.getShopTrend));

  /**
   * @route   GET /api/v1/waisik/stats/shop/:shopId/rating-trend
   * @desc    获取店铺评分趋势
   * @access  Public
   */
  router.get('/shop/:shopId/rating-trend', asyncHandler(statsController.getShopRatingTrend));

  /**
   * @route   GET /api/v1/waisik/stats/shop/:shopId/rating-distribution
   * @desc    获取店铺评分分布
   * @access  Public
   */
  router.get('/shop/:shopId/rating-distribution', asyncHandler(statsController.getShopRatingDistribution));

  /**
   * @route   GET /api/v1/waisik/stats/shop/:shopId/top-records
   * @desc    获取店铺热门笔记
   * @access  Public
   */
  router.get('/shop/:shopId/top-records', asyncHandler(statsController.getShopTopRecords));

  /**
   * @route   GET /api/v1/waisik/stats/shop/:shopId/top-visitors
   * @desc    获取店铺活跃用户
   * @access  Public
   */
  router.get('/shop/:shopId/top-visitors', asyncHandler(statsController.getShopTopVisitors));

  return router;
}
