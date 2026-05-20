/**
 * 推荐/发现控制器
 *
 * 处理推荐和发现相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { z } from 'zod';
import { ExploreService } from '../services/explore.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';

/**
 * 综合推荐流 Query Schema
 */
const RecommendedFeedQuerySchema = z.object({
  lat: z.string().optional().transform((val) => (val ? parseFloat(val) : undefined)),
  lng: z.string().optional().transform((val) => (val ? parseFloat(val) : undefined)),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 分页 Query Schema
 */
const PaginationQuerySchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 附近内容 Query Schema
 */
const NearbyQuerySchema = z.object({
  lat: z.string().transform((val) => parseFloat(val)),
  lng: z.string().transform((val) => parseFloat(val)),
  radius: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 5000)),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 热门内容 Query Schema
 */
const HotQuerySchema = z.object({
  days: z.string().optional().transform((val) => (val ? parseInt(val, 10) : undefined)),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 最新笔记 Query Schema
 */
const LatestQuerySchema = z.object({
  categoryId: z.string().optional(),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 推荐/发现控制器类
 */
export class ExploreController {
  private exploreService: ExploreService;

  constructor(connection: Connection) {
    this.exploreService = new ExploreService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/explore/feed:
   *   get:
   *     summary: 综合推荐流
   *     description: 获取混合多种策略的个性化推荐内容
   *     tags:
   *       - Waisik - 推荐/发现
   *     parameters:
   *       - in: query
   *         name: lat
   *         schema:
   *           type: number
   *         description: 纬度（可选）
   *       - in: query
   *         name: lng
   *         schema:
   *           type: number
   *         description: 经度（可选）
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 查询成功
   *       400:
   *         description: 参数错误
   */
  getRecommendedFeed = async (req: Request, res: Response) => {
    const userId = req.user?.userId || null;
    const query = Validator.validate(RecommendedFeedQuerySchema, req.query);

    const result = await this.exploreService.getRecommendedFeed(
      userId,
      query.lat,
      query.lng,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/explore/following:
   *   get:
   *     summary: 关注动态
   *     description: 获取关注用户的最新笔记（需要登录）
   *     tags:
   *       - Waisik - 推荐/发现
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getFollowingFeed = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const query = Validator.validate(PaginationQuerySchema, req.query);

    const result = await this.exploreService.getFollowingFeed(
      userId,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/explore/nearby/records:
   *   get:
   *     summary: 附近笔记
   *     description: 获取附近的探店笔记
   *     tags:
   *       - Waisik - 推荐/发现
   *     parameters:
   *       - in: query
   *         name: lat
   *         required: true
   *         schema:
   *           type: number
   *         description: 纬度
   *       - in: query
   *         name: lng
   *         required: true
   *         schema:
   *           type: number
   *         description: 经度
   *       - in: query
   *         name: radius
   *         schema:
   *           type: integer
   *           default: 5000
   *         description: 搜索半径（米）
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 查询成功
   *       400:
   *         description: 参数错误
   */
  getNearbyRecords = async (req: Request, res: Response) => {
    const query = Validator.validate(NearbyQuerySchema, req.query);

    const result = await this.exploreService.getNearbyRecords(
      query.lat,
      query.lng,
      query.radius,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/explore/nearby/shops:
   *   get:
   *     summary: 附近店铺
   *     description: 获取附近的店铺
   *     tags:
   *       - Waisik - 推荐/发现
   *     parameters:
   *       - in: query
   *         name: lat
   *         required: true
   *         schema:
   *           type: number
   *         description: 纬度
   *       - in: query
   *         name: lng
   *         required: true
   *         schema:
   *           type: number
   *         description: 经度
   *       - in: query
   *         name: radius
   *         schema:
   *           type: integer
   *           default: 5000
   *         description: 搜索半径（米）
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 返回数量
   *     responses:
   *       200:
   *         description: 查询成功
   *       400:
   *         description: 参数错误
   */
  getNearbyShops = async (req: Request, res: Response) => {
    const query = Validator.validate(NearbyQuerySchema, req.query);

    const shops = await this.exploreService.getNearbyShops(
      query.lat,
      query.lng,
      query.radius,
      query.limit
    );

    return successResponse(res, shops);
  };

  /**
   * @swagger
   * /v1/waisik/explore/hot/records:
   *   get:
   *     summary: 热门笔记
   *     description: 获取热门探店笔记
   *     tags:
   *       - Waisik - 推荐/发现
   *     parameters:
   *       - in: query
   *         name: days
   *         schema:
   *           type: integer
   *         description: 时间范围（天数）
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getHotRecords = async (req: Request, res: Response) => {
    const query = Validator.validate(HotQuerySchema, req.query);

    const result = await this.exploreService.getHotRecords(
      query.page,
      query.limit,
      query.days
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/explore/hot/shops:
   *   get:
   *     summary: 热门店铺
   *     description: 获取热门店铺
   *     tags:
   *       - Waisik - 推荐/发现
   *     parameters:
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getHotShops = async (req: Request, res: Response) => {
    const query = Validator.validate(PaginationQuerySchema, req.query);

    const result = await this.exploreService.getHotShops(query.page, query.limit);

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/explore/latest:
   *   get:
   *     summary: 最新笔记
   *     description: 获取最新发布的探店笔记
   *     tags:
   *       - Waisik - 推荐/发现
   *     parameters:
   *       - in: query
   *         name: categoryId
   *         schema:
   *           type: string
   *         description: 分类 ID（可选）
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 20
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getLatestRecords = async (req: Request, res: Response) => {
    const query = Validator.validate(LatestQuerySchema, req.query);

    const result = await this.exploreService.getLatestRecords(
      query.categoryId,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };
}
