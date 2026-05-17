/**
 * 点赞控制器
 *
 * 处理点赞相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { z } from 'zod';
import { LikeService } from '../services/like.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';

/**
 * 创建点赞 DTO Schema
 */
const CreateLikeSchema = z.object({
  targetType: z.enum(['shop', 'explore_record']),
  targetId: z.string().min(1),
});

/**
 * 删除点赞 Query Schema
 */
const DeleteLikeQuerySchema = z.object({
  targetType: z.enum(['shop', 'explore_record']),
  targetId: z.string().min(1),
});

/**
 * 点赞控制器类
 */
export class LikeController {
  private likeService: LikeService;

  constructor(connection: Connection) {
    this.likeService = new LikeService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/likes:
   *   post:
   *     summary: 点赞
   *     description: 对店铺或探店笔记点赞（需要登录）
   *     tags:
   *       - Waisik - 点赞
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - targetType
   *               - targetId
   *             properties:
   *               targetType:
   *                 type: string
   *                 enum: [shop, explore_record]
   *                 description: 点赞目标类型
   *               targetId:
   *                 type: string
   *                 description: 目标ID
   *     responses:
   *       201:
   *         description: 点赞成功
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
   *                   example: "点赞成功"
   *                 data:
   *                   type: null
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  createLike = async (req: Request, res: Response) => {
    const { targetType, targetId } = Validator.validate(CreateLikeSchema, req.body);
    const userId = req.user!.userId;

    await this.likeService.createLike(userId, targetType, targetId);

    successResponse(res, null, '点赞成功', 201);
  };

  /**
   * @swagger
   * /v1/waisik/likes:
   *   delete:
   *     summary: 取消点赞
   *     description: 取消对店铺或探店笔记的点赞（需要登录）
   *     tags:
   *       - Waisik - 点赞
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: targetType
   *         required: true
   *         schema:
   *           type: string
   *           enum: [shop, explore_record]
   *         description: 点赞目标类型
   *       - in: query
   *         name: targetId
   *         required: true
   *         schema:
   *           type: string
   *         description: 目标ID
   *     responses:
   *       200:
   *         description: 取消点赞成功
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
   *                   example: "取消点赞成功"
   *                 data:
   *                   type: null
   *                 timestamp:
   *                   type: number
   *       401:
   *         description: 未授权
   */
  deleteLike = async (req: Request, res: Response) => {
    const { targetType, targetId } = Validator.validate(DeleteLikeQuerySchema, req.query);
    const userId = req.user!.userId;

    await this.likeService.deleteLike(userId, targetType, targetId);

    successResponse(res, null, '取消点赞成功');
  };
}
