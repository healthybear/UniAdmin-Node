/**
 * 统计分析控制器
 *
 * 处理统计分析相关的 HTTP 请求
 * 提供个人统计、全局统计、店铺统计的查询接口
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { StatsService } from '../services/stats.service';
import { successResponse } from '../../../shared/utils/response';

/**
 * 统计控制器类
 */
export class StatsController {
  private statsService: StatsService;

  constructor(connection: Connection) {
    this.statsService = new StatsService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/stats/user/overview:
   *   get:
   *     summary: 获取个人探店概览
   *     description: 获取当前用户的探店统计概览数据
   *     tags:
   *       - Waisik - 统计分析
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUserOverview = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const stats = await this.statsService.getUserStats(userId);

    return successResponse(res, stats?.overview || null);
  };

  /**
   * @swagger
   * /v1/waisik/stats/user/trend:
   *   get:
   *     summary: 获取个人探店趋势
   *     description: 获取最近 6 个月的探店趋势数据（折线图）
   *     tags:
   *       - Waisik - 统计分析
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUserTrend = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const stats = await this.statsService.getUserStats(userId);

    return successResponse(res, stats?.trend || null);
  };

  /**
   * @swagger
   * /v1/waisik/stats/user/category:
   *   get:
   *     summary: 获取个人分类偏好
   *     description: 获取各分类的探店次数占比（饼图数据）
   *     tags:
   *       - Waisik - 统计分析
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUserCategory = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const stats = await this.statsService.getUserStats(userId);

    return successResponse(res, stats?.categoryDistribution || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/user/price:
   *   get:
   *     summary: 获取个人消费分析
   *     description: 获取不同价格区间的探店次数（柱状图数据）
   *     tags:
   *       - Waisik - 统计分析
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUserPrice = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const stats = await this.statsService.getUserStats(userId);

    return successResponse(res, stats?.priceDistribution || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/user/rating:
   *   get:
   *     summary: 获取个人评分分布
   *     description: 获取 1-5 星的评分次数（柱状图数据）
   *     tags:
   *       - Waisik - 统计分析
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUserRating = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const stats = await this.statsService.getUserStats(userId);

    return successResponse(res, stats?.ratingDistribution || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/user/top-shops:
   *   get:
   *     summary: 获取个人热门店铺 Top 10
   *     description: 获取去过最多的店铺 Top 10
   *     tags:
   *       - Waisik - 统计分析
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUserTopShops = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const stats = await this.statsService.getUserStats(userId);

    return successResponse(res, stats?.topShops || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/user/geo-heatmap:
   *   get:
   *     summary: 获取个人地图热力图
   *     description: 获取探店地理分布数据
   *     tags:
   *       - Waisik - 统计分析
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUserGeoHeatmap = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const stats = await this.statsService.getUserStats(userId);

    return successResponse(res, stats?.geoHeatmap || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/user/time-heatmap:
   *   get:
   *     summary: 获取个人时间热力图
   *     description: 获取一周探店时间分布数据
   *     tags:
   *       - Waisik - 统计分析
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUserTimeHeatmap = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const stats = await this.statsService.getUserStats(userId);

    return successResponse(res, stats?.timeHeatmap || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/user/tags:
   *   get:
   *     summary: 获取个人标签云
   *     description: 获取最常用的标签
   *     tags:
   *       - Waisik - 统计分析
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getUserTags = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const stats = await this.statsService.getUserStats(userId);

    return successResponse(res, stats?.tagCloud || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/platform/overview:
   *   get:
   *     summary: 获取平台概览
   *     description: 获取平台整体统计数据
   *     tags:
   *       - Waisik - 统计分析
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getPlatformOverview = async (_req: Request, res: Response) => {
    const stats = await this.statsService.getPlatformStats();

    return successResponse(res, stats?.overview || null);
  };

  /**
   * @swagger
   * /v1/waisik/stats/platform/growth:
   *   get:
   *     summary: 获取平台增长趋势
   *     description: 获取最近 12 个月的增长趋势数据（折线图）
   *     tags:
   *       - Waisik - 统计分析
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getPlatformGrowth = async (_req: Request, res: Response) => {
    const stats = await this.statsService.getPlatformStats();

    return successResponse(res, stats?.growthTrend || null);
  };

  /**
   * @swagger
   * /v1/waisik/stats/platform/categories:
   *   get:
   *     summary: 获取热门分类排行
   *     description: 获取各分类的店铺数、笔记数排行
   *     tags:
   *       - Waisik - 统计分析
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getPlatformCategories = async (_req: Request, res: Response) => {
    const stats = await this.statsService.getPlatformStats();

    return successResponse(res, stats?.topCategories || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/platform/shops:
   *   get:
   *     summary: 获取热门店铺排行
   *     description: 获取按热度排序的店铺 Top 50
   *     tags:
   *       - Waisik - 统计分析
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getPlatformShops = async (_req: Request, res: Response) => {
    const stats = await this.statsService.getPlatformStats();

    return successResponse(res, stats?.topShops || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/platform/records:
   *   get:
   *     summary: 获取热门笔记排行
   *     description: 获取按热度排序的笔记 Top 50
   *     tags:
   *       - Waisik - 统计分析
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getPlatformRecords = async (_req: Request, res: Response) => {
    const stats = await this.statsService.getPlatformStats();

    return successResponse(res, stats?.topRecords || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/platform/users:
   *   get:
   *     summary: 获取活跃用户排行
   *     description: 获取按影响力排序的用户 Top 50
   *     tags:
   *       - Waisik - 统计分析
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getPlatformUsers = async (_req: Request, res: Response) => {
    const stats = await this.statsService.getPlatformStats();

    return successResponse(res, stats?.topUsers || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/shop/{shopId}/overview:
   *   get:
   *     summary: 获取店铺统计概览
   *     description: 获取店铺的整体统计数据
   *     tags:
   *       - Waisik - 统计分析
   *     parameters:
   *       - in: path
   *         name: shopId
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺 ID
   *     responses:
   *       200:
   *         description: 查询成功
   *       404:
   *         description: 店铺不存在
   */
  getShopOverview = async (req: Request, res: Response) => {
    const shopId = Array.isArray(req.params.shopId) ? req.params.shopId[0] : req.params.shopId;
    const stats = await this.statsService.getShopStats(shopId);

    return successResponse(res, stats?.overview || null);
  };

  /**
   * @swagger
   * /v1/waisik/stats/shop/{shopId}/trend:
   *   get:
   *     summary: 获取店铺趋势数据
   *     description: 获取最近 12 个月的趋势数据（折线图）
   *     tags:
   *       - Waisik - 统计分析
   *     parameters:
   *       - in: path
   *         name: shopId
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺 ID
   *     responses:
   *       200:
   *         description: 查询成功
   *       404:
   *         description: 店铺不存在
   */
  getShopTrend = async (req: Request, res: Response) => {
    const shopId = Array.isArray(req.params.shopId) ? req.params.shopId[0] : req.params.shopId;
    const stats = await this.statsService.getShopStats(shopId);

    return successResponse(res, stats?.trend || null);
  };

  /**
   * @swagger
   * /v1/waisik/stats/shop/{shopId}/rating-trend:
   *   get:
   *     summary: 获取店铺评分趋势
   *     description: 获取最近 12 个月的评分趋势（折线图）
   *     tags:
   *       - Waisik - 统计分析
   *     parameters:
   *       - in: path
   *         name: shopId
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺 ID
   *     responses:
   *       200:
   *         description: 查询成功
   *       404:
   *         description: 店铺不存在
   */
  getShopRatingTrend = async (req: Request, res: Response) => {
    const shopId = Array.isArray(req.params.shopId) ? req.params.shopId[0] : req.params.shopId;
    const stats = await this.statsService.getShopStats(shopId);

    return successResponse(res, stats?.ratingTrend || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/shop/{shopId}/rating-distribution:
   *   get:
   *     summary: 获取店铺评分分布
   *     description: 获取 1-5 星的评分次数占比（柱状图）
   *     tags:
   *       - Waisik - 统计分析
   *     parameters:
   *       - in: path
   *         name: shopId
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺 ID
   *     responses:
   *       200:
   *         description: 查询成功
   *       404:
   *         description: 店铺不存在
   */
  getShopRatingDistribution = async (req: Request, res: Response) => {
    const shopId = Array.isArray(req.params.shopId) ? req.params.shopId[0] : req.params.shopId;
    const stats = await this.statsService.getShopStats(shopId);

    return successResponse(res, stats?.ratingDistribution || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/shop/{shopId}/top-records:
   *   get:
   *     summary: 获取店铺热门笔记
   *     description: 获取该店铺的热门笔记 Top 10
   *     tags:
   *       - Waisik - 统计分析
   *     parameters:
   *       - in: path
   *         name: shopId
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺 ID
   *     responses:
   *       200:
   *         description: 查询成功
   *       404:
   *         description: 店铺不存在
   */
  getShopTopRecords = async (req: Request, res: Response) => {
    const shopId = Array.isArray(req.params.shopId) ? req.params.shopId[0] : req.params.shopId;
    const stats = await this.statsService.getShopStats(shopId);

    return successResponse(res, stats?.topRecords || []);
  };

  /**
   * @swagger
   * /v1/waisik/stats/shop/{shopId}/top-visitors:
   *   get:
   *     summary: 获取店铺活跃用户
   *     description: 获取来这家店最多的用户 Top 10
   *     tags:
   *       - Waisik - 统计分析
   *     parameters:
   *       - in: path
   *         name: shopId
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺 ID
   *     responses:
   *       200:
   *         description: 查询成功
   *       404:
   *         description: 店铺不存在
   */
  getShopTopVisitors = async (req: Request, res: Response) => {
    const shopId = Array.isArray(req.params.shopId) ? req.params.shopId[0] : req.params.shopId;
    const stats = await this.statsService.getShopStats(shopId);

    return successResponse(res, stats?.topVisitors || []);
  };
}
