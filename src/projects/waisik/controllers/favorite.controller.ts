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
   * 获取收藏列表
   */
  getFavoriteList = async (req: Request, res: Response) => {
    const { pageNum, pageSize } = Validator.validate(PaginationQuerySchema, req.query);
    const userId = req.user!.userId;

    const result = await this.favoriteService.getFavoriteList(userId, pageNum, pageSize);

    successResponse(res, result, '获取收藏列表成功');
  };

  /**
   * 收藏店铺
   */
  createFavorite = async (req: Request, res: Response) => {
    const { shopId } = Validator.validate(CreateFavoriteSchema, req.body);
    const userId = req.user!.userId;

    await this.favoriteService.createFavorite(userId, shopId);

    successResponse(res, null, '收藏成功', 201);
  };

  /**
   * 取消收藏
   */
  deleteFavorite = async (req: Request, res: Response) => {
    const { shopId } = req.params;
    const userId = req.user!.userId;

    await this.favoriteService.deleteFavorite(userId, String(shopId));

    successResponse(res, null, '取消收藏成功');
  };
}
