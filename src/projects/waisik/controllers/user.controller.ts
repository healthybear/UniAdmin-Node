/**
 * 用户信息控制器
 *
 * 处理用户信息相关的 HTTP 请求
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { getUserModel } from '../../../shared/models/User';
import { getExploreRecordModel } from '../models/ExploreRecord';
import { getFavoriteModel } from '../models/Favorite';
import { Validator } from '../../../shared/utils/validator';
import { successResponse } from '../../../shared/utils/response';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import { PaginationQuerySchema } from '../types/common.types';

/**
 * 用户信息控制器类
 */
export class UserController {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * 获取用户信息
   */
  getUserInfo = async (req: Request, res: Response) => {
    const { id } = req.params;
    const UserModel = getUserModel(this.connection);
    const ExploreRecordModel = getExploreRecordModel(this.connection);
    const FavoriteModel = getFavoriteModel(this.connection);

    // 查询用户基本信息
    const user = await UserModel.findById(id).lean();
    if (!user) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '用户不存在',
      });
    }

    // 统计用户数据
    const userId = String(id);
    const [recordCount, favoriteCount] = await Promise.all([
      ExploreRecordModel.countDocuments({ user: userId, status: 'published' } as any),
      FavoriteModel.countDocuments({ user: userId } as any),
    ]);

    const result = {
      id: user._id,
      nickname: user.nickname || '匿名用户',
      avatarUrl: user.avatarUrl || '',
      recordCount,
      favoriteCount,
    };

    successResponse(res, result, '获取用户信息成功');
  };

  /**
   * 获取用户的探店笔记列表
   */
  getUserExploreRecords = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { pageNum, pageSize } = Validator.validate(PaginationQuerySchema, req.query);
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    const userId = String(id);

    // 查询总数
    const total = await ExploreRecordModel.countDocuments({
      user: userId,
      status: 'published',
    } as any);

    // 查询列表
    const list = await ExploreRecordModel.find({
      user: userId,
      status: 'published',
    } as any)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .lean();

    const result = {
      list,
      total,
      pageNum,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };

    successResponse(res, result, '获取用户笔记列表成功');
  };

  /**
   * 获取用户的收藏列表
   */
  getUserFavorites = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { pageNum, pageSize } = Validator.validate(PaginationQuerySchema, req.query);
    const FavoriteModel = getFavoriteModel(this.connection);

    const userId = String(id);

    // 查询总数
    const total = await FavoriteModel.countDocuments({ user: userId } as any);

    // 查询列表
    const favorites = await FavoriteModel.find({ user: userId } as any)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .populate('shop')
      .lean();

    // 提取店铺信息
    const list = favorites.map((fav) => ({
      ...fav.shop,
      favoritedAt: fav.createdAt,
    }));

    const result = {
      list,
      total,
      pageNum,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };

    successResponse(res, result, '获取用户收藏列表成功');
  };
}
