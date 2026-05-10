/**
 * 店铺业务逻辑服务
 *
 * 提供店铺的 CRUD 操作、地理位置查询、统计更新等功能
 */

import { Connection } from 'mongoose';
import { getShopModel } from '../models/Shop';
import { getCategoryModel } from '../models/Category';
import { getFavoriteModel } from '../models/Favorite';
import { getLikeModel } from '../models/Like';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import type {
  ICreateShopDto,
  IUpdateShopDto,
  IShopListQuery,
  IShop,
  IShopDetail,
  IShopTag,
} from '../types/shop.types';
import type { IPaginationResponse } from '../types/common.types';

/**
 * 店铺服务类
 */
export class ShopService {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * 获取店铺列表
   * @param query - 查询参数
   * @param userId - 当前用户 ID（可选，用于查询收藏和点赞状态）
   */
  async getShopList(
    query: IShopListQuery,
    _userId?: string
  ): Promise<IPaginationResponse<IShop>> {
    const ShopModel = getShopModel(this.connection);
    const { pageNum, pageSize, categoryId, keyword, lat, lng, radius, sortBy } = query;

    // 构建查询条件
    const filter: any = { status: 'active' };

    // 分类筛选
    if (categoryId) {
      filter.category = categoryId;
    }

    // 关键词搜索（店铺名称或地址）
    if (keyword) {
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { address: { $regex: keyword, $options: 'i' } },
      ];
    }

    // 地理位置搜索
    if (lat !== undefined && lng !== undefined) {
      filter.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat],
          },
          $maxDistance: radius || 5000,
        },
      };
    }

    // 构建排序
    let sort: any = {};
    switch (sortBy) {
      case 'popular':
        sort = { favoriteCount: -1, likeCount: -1 };
        break;
      case 'rating':
        sort = { rating: -1, reviewCount: -1 };
        break;
      case 'distance':
        // 地理位置搜索时自动按距离排序
        break;
      case 'latest':
      default:
        sort = { createdAt: -1 };
        break;
    }

    // 查询总数
    const total = await ShopModel.countDocuments(filter);

    // 查询列表
    const list = await ShopModel.find(filter)
      .sort(sort)
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .populate('category', 'name icon')
      .lean();

    return {
      list: list as any[],
      total,
      pageNum,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * 获取店铺详情
   * @param shopId - 店铺 ID
   * @param userId - 当前用户 ID（可选，用于查询收藏和点赞状态）
   */
  async getShopDetail(shopId: string, userId?: string): Promise<IShopDetail> {
    const ShopModel = getShopModel(this.connection);
    const shop = await ShopModel.findById(shopId)
      .populate('category', 'name icon')
      .lean();

    if (!shop) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '店铺不存在',
      });
    }

    // 获取标签统计
    const tags = await this.getShopTags(shopId);

    // 查询用户交互状态
    let isFavorited = false;
    let isLiked = false;

    if (userId) {
      const FavoriteModel = getFavoriteModel(this.connection);
      const LikeModel = getLikeModel(this.connection);

      [isFavorited, isLiked] = await Promise.all([
        FavoriteModel.checkFavorite(userId, shopId),
        LikeModel.checkLike(userId, 'shop', shopId),
      ]);
    }

    return {
      ...(shop as any),
      tags,
      isFavorited,
      isLiked,
    };
  }

  /**
   * 创建店铺
   * @param dto - 创建店铺 DTO
   * @param userId - 创建者 ID
   */
  async createShop(dto: ICreateShopDto, _userId: string): Promise<IShop> {
    const ShopModel = getShopModel(this.connection);
    const CategoryModel = getCategoryModel(this.connection);

    // 验证分类是否存在
    const category = await CategoryModel.findById(dto.category);
    if (!category) {
      throw new BusinessError({
        code: ERROR_CODES.INVALID_PARAMETER,
        message: '分类不存在',
      });
    }

    // 转换地理位置格式为 GeoJSON
    const shopData: any = {
      ...dto,
      location: {
        type: 'Point' as const,
        coordinates: [dto.location.longitude, dto.location.latitude],
      },
    };

    const shop = await ShopModel.create(shopData);
    return shop.toObject() as any;
  }

  /**
   * 更新店铺
   * @param shopId - 店铺 ID
   * @param dto - 更新店铺 DTO
   * @param userId - 操作者 ID
   */
  async updateShop(
    shopId: string,
    dto: IUpdateShopDto,
    _userId: string
  ): Promise<IShop> {
    const ShopModel = getShopModel(this.connection);

    const shop = await ShopModel.findById(shopId);
    if (!shop) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '店铺不存在',
      });
    }

    // 如果更新分类，验证分类是否存在
    if (dto.category) {
      const CategoryModel = getCategoryModel(this.connection);
      const category = await CategoryModel.findById(dto.category);
      if (!category) {
        throw new BusinessError({
          code: ERROR_CODES.INVALID_PARAMETER,
          message: '分类不存在',
        });
      }
    }

    // 如果更新地理位置，转换为 GeoJSON 格式
    if (dto.location) {
      (dto as any).location = {
        type: 'Point' as const,
        coordinates: [dto.location.longitude, dto.location.latitude],
      };
    }

    Object.assign(shop, dto);
    await shop.save();

    return shop.toObject() as any;
  }

  /**
   * 删除店铺（软删除）
   * @param shopId - 店铺 ID
   * @param userId - 操作者 ID
   */
  async deleteShop(shopId: string, _userId: string): Promise<void> {
    const ShopModel = getShopModel(this.connection);

    const shop = await ShopModel.findById(shopId);
    if (!shop) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '店铺不存在',
      });
    }

    shop.status = 'deleted';
    await shop.save();
  }

  /**
   * 获取店铺的标签统计
   * @param shopId - 店铺 ID
   */
  async getShopTags(shopId: string): Promise<IShopTag[]> {
    const ExploreRecordModel = this.connection.model('ExploreRecord');

    const tags = await ExploreRecordModel.aggregate([
      { $match: { shop: shopId, status: 'published' } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 },
      { $project: { _id: 0, name: '$_id', count: 1 } },
    ]);

    return tags;
  }

  /**
   * 更新店铺统计信息
   * @param shopId - 店铺 ID
   * @param field - 统计字段
   * @param increment - 增量（正数增加，负数减少）
   */
  async updateShopStats(
    shopId: string,
    field: 'reviewCount' | 'favoriteCount' | 'likeCount',
    increment: number
  ): Promise<void> {
    const ShopModel = getShopModel(this.connection);
    await ShopModel.findByIdAndUpdate(shopId, {
      $inc: { [field]: increment },
    });
  }

  /**
   * 更新店铺评分
   * @param shopId - 店铺 ID
   */
  async updateShopRating(shopId: string): Promise<void> {
    const ShopModel = getShopModel(this.connection);
    const ExploreRecordModel = this.connection.model('ExploreRecord');

    // 计算平均评分
    const result = await ExploreRecordModel.aggregate([
      { $match: { shop: shopId, status: 'published' } },
      { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    if (result.length > 0) {
      const { avgRating, count } = result[0];
      await ShopModel.findByIdAndUpdate(shopId, {
        rating: Math.round(avgRating * 10) / 10,
        reviewCount: count,
      });
    }
  }
}
