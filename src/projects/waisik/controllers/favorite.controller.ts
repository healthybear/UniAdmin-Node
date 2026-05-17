/**
 * 收藏控制器
 *
 * 处理收藏相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { z } from 'zod';
import { FavoriteService } from '../services/favorite.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';
import { PaginationQuerySchema } from '../types/common.types';

/**
 * 创建收藏 DTO Schema
 */
const CreateFavoriteSchema = z.object({
  shopId: z.string().min(1),
});

/**
 * 收藏控制器类
 */
export class FavoriteController {
  private favoriteService: FavoriteService;

  constructor(connection: Connection) {
    this.favoriteService = new FavoriteService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/favorites:
   *   get:
   *     summary: 获取收藏列表
   *     description: 获取当前用户的收藏店铺列表（需要登录）
   *     tags:
   *       - Waisik - 收藏
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: pageNum
   *         schema:
   *           type: number
   *           default: 1
   *         description: 页码
   *       - in: query
   *         name: pageSize
   *         schema:
   *           type: number
   *           default: 10
   *         description: 每页数量
   *     responses:
   *       200:
   *         description: 获取成功
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 code:
   *                   type: number
   *                   example: 0
   *                 message:
   *                   type: string
   *                   example: "获取收藏列表成功"
   *                 data:
   *                   type: object
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  getFavoriteList = async (req: Request, res: Response) => {
    const { pageNum, pageSize } = Validator.validate(PaginationQuerySchema, req.query);
    const userId = req.user!.userId;

    const result = await this.favoriteService.getFavoriteList(userId, pageNum, pageSize);

    successResponse(res, result, '获取收藏列表成功');
  };

  /**
   * @swagger
   * /v1/waisik/favorites:
   *   post:
   *     summary: 收藏店铺
   *     description: 添加店铺到收藏列表（需要登录）
   *     tags:
   *       - Waisik - 收藏
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - shopId
   *             properties:
   *               shopId:
   *                 type: string
   *                 description: 店铺ID
   *     responses:
   *       201:
   *         description: 收藏成功
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 code:
   *                   type: number
   *                   example: 0
   *                 message:
   *                   type: string
   *                   example: "收藏成功"
   *                 data:
   *                   type: null
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  createFavorite = async (req: Request, res: Response) => {
    const { shopId } = Validator.validate(CreateFavoriteSchema, req.body);
    const userId = req.user!.userId;

    await this.favoriteService.createFavorite(userId, shopId);

    successResponse(res, null, '收藏成功', 201);
  };

  /**
   * @swagger
   * /v1/waisik/favorites/{shopId}:
   *   delete:
   *     summary: 取消收藏
   *     description: 从收藏列表中移除店铺（需要登录）
   *     tags:
   *       - Waisik - 收藏
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: shopId
   *         required: true
   *         schema:
   *           type: string
   *         description: 店铺ID
   *     responses:
   *       200:
   *         description: 取消收藏成功
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 code:
   *                   type: number
   *                   example: 0
   *                 message:
   *                   type: string
   *                   example: "取消收藏成功"
   *                 data:
   *                   type: null
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  deleteFavorite = async (req: Request, res: Response) => {
    const { shopId } = req.params;
    const userId = req.user!.userId;

    await this.favoriteService.deleteFavorite(userId, String(shopId));

    successResponse(res, null, '取消收藏成功');
  };
}
