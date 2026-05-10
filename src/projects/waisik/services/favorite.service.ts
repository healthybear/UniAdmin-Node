/**
 * 收藏业务逻辑服务
 *
 * 提供店铺收藏和取消收藏功能
 */

import { Connection, Types } from 'mongoose';
import { getFavoriteModel } from '../models/Favorite';
import { getShopModel } from '../models/Shop';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import { ShopService } from './shop.service';
import type { IPaginationResponse } from '../types/common.types';

/**
 * 收藏服务类
 */
export class FavoriteService {
  private connection: Connection;
  private shopService: ShopService;

  constructor(connection: Connection) {
    this.connection = connection;
    this.shopService = new ShopService(connection);
  }

  /**
   * 获取用户的收藏列表
   * @param userId - 用户 ID
   * @param pageNum - 页码
   * @param pageSize - 每页数量
   */
  async getFavoriteList(
    userId: string,
    pageNum: number,
    pageSize: number
  ): Promise<IPaginationResponse<any>> {
    const FavoriteModel = getFavoriteModel(this.connection);

    // 查询总数
    const total = await FavoriteModel.countDocuments({ user: new Types.ObjectId(userId) } as any);

    // 查询列表
    const favorites = await FavoriteModel.find({ user: new Types.ObjectId(userId) } as any)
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

    return {
      list,
      total,
      pageNum,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * 收藏店铺
   * @param userId - 用户 ID
   * @param shopId - 店铺 ID
   */
  async createFavorite(userId: string, shopId: string): Promise<void> {
    const FavoriteModel = getFavoriteModel(this.connection);
    const ShopModel = getShopModel(this.connection);

    // 验证店铺是否存在
    const shop = await ShopModel.findById(shopId);
    if (!shop) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '店铺不存在',
      });
    }

    // 检查是否已收藏
    const existing = await FavoriteModel.findOne({
      user: new Types.ObjectId(userId),
      shop: new Types.ObjectId(shopId)
    } as any);
    if (existing) {
      throw new BusinessError({
        code: ERROR_CODES.INVALID_REQUEST,
        message: '已收藏该店铺',
      });
    }

    // 创建收藏
    await FavoriteModel.create({
      user: new Types.ObjectId(userId),
      shop: new Types.ObjectId(shopId)
    } as any);

    // 更新店铺收藏数
    await this.shopService.updateShopStats(shopId, 'favoriteCount', 1);
  }

  /**
   * 取消收藏
   * @param userId - 用户 ID
   * @param shopId - 店铺 ID
   */
  async deleteFavorite(userId: string, shopId: string): Promise<void> {
    const FavoriteModel = getFavoriteModel(this.connection);

    const favorite = await FavoriteModel.findOne({
      user: new Types.ObjectId(userId),
      shop: new Types.ObjectId(shopId)
    } as any);
    if (!favorite) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '未收藏该店铺',
      });
    }

    await favorite.deleteOne();

    // 更新店铺收藏数
    await this.shopService.updateShopStats(shopId, 'favoriteCount', -1);
  }

  /**
   * 检查是否已收藏
   * @param userId - 用户 ID
   * @param shopId - 店铺 ID
   */
  async checkFavorite(userId: string, shopId: string): Promise<boolean> {
    const FavoriteModel = getFavoriteModel(this.connection);
    return FavoriteModel.checkFavorite(userId, shopId);
  }
}
