/**
 * 关注控制器
 *
 * 处理关注相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { z } from 'zod';
import { FollowService } from '../services/follow.service';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';

/**
 * 关注用户 DTO Schema
 */
const FollowUserSchema = z.object({
  userId: z.string().min(1, '用户 ID 不能为空'),
});

/**
 * 查询列表 Query Schema
 */
const GetListQuerySchema = z.object({
  userId: z.string().min(1, '用户 ID 不能为空'),
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
});

/**
 * 批量查询关注状态 DTO Schema
 */
const BatchCheckSchema = z.object({
  userIds: z.array(z.string()).min(1, '用户 ID 列表不能为空').max(100, '最多查询 100 个用户'),
});

/**
 * 关注控制器类
 */
export class FollowController {
  private followService: FollowService;

  constructor(connection: Connection) {
    this.followService = new FollowService(connection);
  }

  /**
   * @swagger
   * /v1/waisik/follows:
   *   post:
   *     summary: 关注用户
   *     description: 关注指定用户（需要登录）
   *     tags:
   *       - Waisik - 关注
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - userId
   *             properties:
   *               userId:
   *                 type: string
   *                 description: 被关注用户 ID
   *     responses:
   *       200:
   *         description: 关注成功
   *       400:
   *         description: 参数错误或已关注
   *       401:
   *         description: 未登录
   *       404:
   *         description: 用户不存在
   */
  followUser = async (req: Request, res: Response) => {
    const followerId = req.user!.userId;
    const dto = Validator.validate(FollowUserSchema, req.body);

    await this.followService.followUser(followerId, dto.userId);

    return successResponse(res, null, '关注成功');
  };

  /**
   * @swagger
   * /v1/waisik/follows:
   *   delete:
   *     summary: 取消关注用户
   *     description: 取消关注指定用户（需要登录）
   *     tags:
   *       - Waisik - 关注
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - userId
   *             properties:
   *               userId:
   *                 type: string
   *                 description: 被取消关注用户 ID
   *     responses:
   *       200:
   *         description: 取消关注成功
   *       400:
   *         description: 参数错误或尚未关注
   *       401:
   *         description: 未登录
   */
  unfollowUser = async (req: Request, res: Response) => {
    const followerId = req.user!.userId;
    const dto = Validator.validate(FollowUserSchema, req.body);

    await this.followService.unfollowUser(followerId, dto.userId);

    return successResponse(res, null, '取消关注成功');
  };

  /**
   * @swagger
   * /v1/waisik/follows/followers:
   *   get:
   *     summary: 查询粉丝列表
   *     description: 查询指定用户的粉丝列表
   *     tags:
   *       - Waisik - 关注
   *     parameters:
   *       - in: query
   *         name: userId
   *         required: true
   *         schema:
   *           type: string
   *         description: 用户 ID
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
  getFollowers = async (req: Request, res: Response) => {
    const query = Validator.validate(GetListQuerySchema, req.query);

    const result = await this.followService.getFollowers(
      query.userId,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/follows/following:
   *   get:
   *     summary: 查询关注列表
   *     description: 查询指定用户的关注列表
   *     tags:
   *       - Waisik - 关注
   *     parameters:
   *       - in: query
   *         name: userId
   *         required: true
   *         schema:
   *           type: string
   *         description: 用户 ID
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
  getFollowing = async (req: Request, res: Response) => {
    const query = Validator.validate(GetListQuerySchema, req.query);

    const result = await this.followService.getFollowing(
      query.userId,
      query.page,
      query.limit
    );

    return successResponse(res, result);
  };

  /**
   * @swagger
   * /v1/waisik/follows/batch-check:
   *   post:
   *     summary: 批量查询关注状态
   *     description: 批量查询当前用户对指定用户列表的关注状态（需要登录）
   *     tags:
   *       - Waisik - 关注
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - userIds
   *             properties:
   *               userIds:
   *                 type: array
   *                 items:
   *                   type: string
   *                 description: 用户 ID 列表（最多 100 个）
   *     responses:
   *       200:
   *         description: 查询成功
   *       400:
   *         description: 参数错误
   *       401:
   *         description: 未登录
   */
  batchCheckFollowStatus = async (req: Request, res: Response) => {
    const followerId = req.user!.userId;
    const dto = Validator.validate(BatchCheckSchema, req.body);

    const result = await this.followService.batchCheckFollowStatus(
      followerId,
      dto.userIds
    );

    return successResponse(res, result);
  };
}
