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
   * 点赞
   */
  createLike = async (req: Request, res: Response) => {
    const { targetType, targetId } = Validator.validate(CreateLikeSchema, req.body);
    const userId = req.user!.userId;

    await this.likeService.createLike(userId, targetType, targetId);

    successResponse(res, null, '点赞成功', 201);
  };

  /**
   * 取消点赞
   */
  deleteLike = async (req: Request, res: Response) => {
    const { targetType, targetId } = Validator.validate(DeleteLikeQuerySchema, req.query);
    const userId = req.user!.userId;

    await this.likeService.deleteLike(userId, targetType, targetId);

    successResponse(res, null, '取消点赞成功');
  };
}
