/**
 * 搜索控制器
 *
 * 处理搜索相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { z } from 'zod';
import { SearchService } from '../services/search.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';

/**
 * 全局搜索 Query Schema
 */
const GlobalSearchQuerySchema = z.object({
  keyword: z.string().min(2, '搜索关键词至少 2 个字符'),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 搜索店铺 Query Schema
 */
const SearchShopsQuerySchema = z.object({
  keyword: z.string().min(2, '搜索关键词至少 2 个字符'),
  categoryId: z.string().optional(),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 搜索笔记 Query Schema
 */
const SearchRecordsQuerySchema = z.object({
  keyword: z.string().min(2, '搜索关键词至少 2 个字符'),
  minRating: z.string().optional().transform((val) => (val ? parseInt(val, 10) : undefined)),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 搜索用户 Query Schema
 */
const SearchUsersQuerySchema = z.object({
  keyword: z.string().min(2, '搜索关键词至少 2 个字符'),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 搜索控制器类
 */
export class SearchController {
  private searchService: SearchService;

  constructor(connection: Connection) {
    this.searchService = new SearchService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/search:
   *   get:
   *     summary: 全局搜索
   *     description: 搜索店铺、笔记、用户
   *     tags:
   *       - Waisik - 搜索
   *     parameters:
   *       - in: query
   *         name: keyword
   *         required: true
   *         schema:
   *           type: string
   *           minLength: 2
   *         description: 搜索关键词（至少 2 个字符）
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
   *         description: 搜索成功
   *       400:
   *         description: 参数错误
   */
  globalSearch = async (req: Request, res: Response) => {
    const query = Validator.validate(GlobalSearchQuerySchema, req.query);

    const result = await this.searchService.globalSearch(
      query.keyword,
      query.page,
      query.limit
    );

    // 记录搜索历史（仅登录用户）
    const userId = req.user?.userId;
    if (userId) {
      await this.searchService.recordSearchHistory(userId, query.keyword);
    }

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/search/shops:
   *   get:
   *     summary: 搜索店铺
   *     description: 按店铺名称、地址、描述搜索店铺
   *     tags:
   *       - Waisik - 搜索
   *     parameters:
   *       - in: query
   *         name: keyword
   *         required: true
   *         schema:
   *           type: string
   *           minLength: 2
   *         description: 搜索关键词（至少 2 个字符）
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
   *         description: 搜索成功
   *       400:
   *         description: 参数错误
   */
  searchShops = async (req: Request, res: Response) => {
    const query = Validator.validate(SearchShopsQuerySchema, req.query);

    const result = await this.searchService.searchShops(
      query.keyword,
      query.page,
      query.limit,
      query.categoryId
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/search/records:
   *   get:
   *     summary: 搜索探店笔记
   *     description: 按笔记内容、店铺名称、菜品名称、标签搜索笔记
   *     tags:
   *       - Waisik - 搜索
   *     parameters:
   *       - in: query
   *         name: keyword
   *         required: true
   *         schema:
   *           type: string
   *           minLength: 2
   *         description: 搜索关键词（至少 2 个字符）
   *       - in: query
   *         name: minRating
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 5
   *         description: 最低评分（可选）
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
   *         description: 搜索成功
   *       400:
   *         description: 参数错误
   */
  searchRecords = async (req: Request, res: Response) => {
    const query = Validator.validate(SearchRecordsQuerySchema, req.query);

    const result = await this.searchService.searchRecords(
      query.keyword,
      query.page,
      query.limit,
      query.minRating
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/search/users:
   *   get:
   *     summary: 搜索用户
   *     description: 按用户昵称搜索用户
   *     tags:
   *       - Waisik - 搜索
   *     parameters:
   *       - in: query
   *         name: keyword
   *         required: true
   *         schema:
   *           type: string
   *           minLength: 2
   *         description: 搜索关键词（至少 2 个字符）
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
   *         description: 搜索成功
   *       400:
   *         description: 参数错误
   */
  searchUsers = async (req: Request, res: Response) => {
    const query = Validator.validate(SearchUsersQuerySchema, req.query);

    const result = await this.searchService.searchUsers(
      query.keyword,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/search/hot-keywords:
   *   get:
   *     summary: 获取热门搜索词
   *     description: 获取最近 7 天的热门搜索词 Top 10
   *     tags:
   *       - Waisik - 搜索
   *     parameters:
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 10
   *         description: 返回数量
   *     responses:
   *       200:
   *         description: 查询成功
   */
  getHotKeywords = async (req: Request, res: Response) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const keywords = await this.searchService.getHotKeywords(limit);

    return successResponse(res, keywords);
  };

  /**
   * @swagger
   * /v1/waisik/search/history:
   *   get:
   *     summary: 获取搜索历史
   *     description: 获取当前用户的搜索历史记录
   *     tags:
   *       - Waisik - 搜索
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 10
   *         description: 返回数量
   *     responses:
   *       200:
   *         description: 查询成功
   *       401:
   *         description: 未登录
   */
  getSearchHistory = async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const history = await this.searchService.getUserSearchHistory(userId, limit);

    return successResponse(res, history);
  };

  /**
   * @swagger
   * /v1/waisik/search/history:
   *   delete:
   *     summary: 清空搜索历史
   *     description: 清空当前用户的搜索历史记录
   *     tags:
   *       - Waisik - 搜索
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: 清空成功
   *       401:
   *         description: 未登录
   */
  clearSearchHistory = async (req: Request, res: Response) => {
    const userId = req.user!.userId;

    await this.searchService.clearUserSearchHistory(userId);

    return successResponse(res, { message: '搜索历史已清空' });
  };
}
