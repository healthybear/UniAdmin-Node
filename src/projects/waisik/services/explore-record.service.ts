/**
 * 探店笔记业务逻辑服务
 *
 * 提供探店笔记的 CRUD 操作、评分计算、标签统计等功能
 */

import { Connection } from 'mongoose';
import { getExploreRecordModel } from '../models/ExploreRecord';
import { getShopModel } from '../models/Shop';
import { getLikeModel } from '../models/Like';
import { getUserModel } from '../../../shared/models/User';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import { ShopService } from './shop.service';
import type {
  ICreateExploreRecordDto,
  IUpdateExploreRecordDto,
  IExploreRecordListQuery,
  IExploreRecord,
  IExploreRecordDetail,
} from '../types/explore-record.types';
import type { IPaginationResponse } from '../types/common.types';

/**
 * 探店笔记服务类
 */
export class ExploreRecordService {
  private connection: Connection;
  private shopService: ShopService;

  constructor(connection: Connection) {
    this.connection = connection;
    this.shopService = new ShopService(connection);
  }

  /**
   * 获取探店笔记列表
   * @param query - 查询参数
   * @param userId - 当前用户 ID（可选，用于查询点赞状态）
   */
  async getExploreRecordList(
    query: IExploreRecordListQuery,
    _userId?: string
  ): Promise<IPaginationResponse<IExploreRecord>> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);
    const { pageNum, pageSize, shopId, userId: queryUserId, tag, minRating, sortBy } = query;

    // 构建查询条件
    const filter: any = { status: 'published' };

    if (shopId) {
      filter.shop = shopId;
    }

    if (queryUserId) {
      filter.user = queryUserId;
    }

    if (tag) {
      filter.tags = tag;
    }

    if (minRating) {
      filter.rating = { $gte: minRating };
    }

    // 构建排序
    let sort: any = {};
    switch (sortBy) {
      case 'popular':
        sort = { likeCount: -1, createdAt: -1 };
        break;
      case 'latest':
      default:
        sort = { createdAt: -1 };
        break;
    }

    // 查询总数
    const total = await ExploreRecordModel.countDocuments(filter);

    // 查询列表
    const list = await ExploreRecordModel.find(filter)
      .sort(sort)
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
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
   * 获取探店笔记详情
   * @param recordId - 笔记 ID
   * @param userId - 当前用户 ID（可选，用于查询点赞状态）
   */
  async getExploreRecordDetail(
    recordId: string,
    userId?: string
  ): Promise<IExploreRecordDetail> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);
    const record = await ExploreRecordModel.findById(recordId).lean();

    if (!record) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '探店笔记不存在',
      });
    }

    // 查询用户点赞状态
    let isLiked = false;
    if (userId) {
      const LikeModel = getLikeModel(this.connection);
      isLiked = await LikeModel.checkLike(userId, 'explore_record', recordId);
    }

    return {
      ...(record as any),
      isLiked,
    };
  }

  /**
   * 创建探店笔记
   * @param dto - 创建笔记 DTO
   * @param userId - 创建者 ID
   */
  async createExploreRecord(
    dto: ICreateExploreRecordDto,
    userId: string
  ): Promise<IExploreRecord> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);
    const ShopModel = getShopModel(this.connection);
    const UserModel = getUserModel(this.connection);

    // 验证店铺是否存在
    const shop = await ShopModel.findById(dto.shop);
    if (!shop) {
      throw new BusinessError({
        code: ERROR_CODES.INVALID_PARAMETER,
        message: '店铺不存在',
      });
    }

    // 获取用户信息
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new BusinessError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: '用户不存在',
      });
    }

    // 创建笔记（包含快照字段）
    const recordData: any = {
      ...dto,
      user: userId,
      // 快照字段
      restaurantName: shop.name,
      restaurantAddress: shop.address,
      userName: user.nickname || '匿名用户',
      userAvatar: user.avatarUrl || '',
    };

    const record = await ExploreRecordModel.create(recordData);

    // 更新店铺统计
    await this.shopService.updateShopStats(dto.shop, 'reviewCount', 1);
    await this.shopService.updateShopRating(dto.shop);

    // 更新用户的笔记数
    await UserModel.findByIdAndUpdate(userId, {
      $inc: { recordCount: 1 },
    });

    return record.toObject() as any;
  }

  /**
   * 更新探店笔记
   * @param recordId - 笔记 ID
   * @param dto - 更新笔记 DTO
   * @param userId - 操作者 ID
   */
  async updateExploreRecord(
    recordId: string,
    dto: IUpdateExploreRecordDto,
    userId: string
  ): Promise<IExploreRecord> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    const record = await ExploreRecordModel.findById(recordId);
    if (!record) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '探店笔记不存在',
      });
    }

    // 权限校验：只能修改自己的笔记
    if (record.user.toString() !== userId) {
      throw new BusinessError({
        code: ERROR_CODES.FORBIDDEN,
        message: '无权修改此笔记',
      });
    }

    // 记录评分是否变化
    const ratingChanged = dto.rating !== undefined && dto.rating !== record.rating;
    const shopId = record.shop.toString();

    Object.assign(record, dto);
    await record.save();

    // 如果评分变化，更新店铺评分
    if (ratingChanged) {
      await this.shopService.updateShopRating(shopId);
    }

    return record.toObject() as any;
  }

  /**
   * 删除探店笔记（软删除）
   * @param recordId - 笔记 ID
   * @param userId - 操作者 ID
   */
  async deleteExploreRecord(recordId: string, userId: string): Promise<void> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);
    const UserModel = getUserModel(this.connection);

    const record = await ExploreRecordModel.findById(recordId);
    if (!record) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '探店笔记不存在',
      });
    }

    // 权限校验：只能删除自己的笔记
    if (record.user.toString() !== userId) {
      throw new BusinessError({
        code: ERROR_CODES.FORBIDDEN,
        message: '无权删除此笔记',
      });
    }

    const shopId = record.shop.toString();

    record.status = 'deleted';
    await record.save();

    // 更新店铺统计
    await this.shopService.updateShopStats(shopId, 'reviewCount', -1);
    await this.shopService.updateShopRating(shopId);

    // 更新用户的笔记数
    await UserModel.findByIdAndUpdate(userId, {
      $inc: { recordCount: -1 },
    });
  }

  /**
   * 更新探店笔记点赞数
   * @param recordId - 笔记 ID
   * @param increment - 增量（正数增加，负数减少）
   */
  async updateRecordLikeCount(recordId: string, increment: number): Promise<void> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);
    await ExploreRecordModel.findByIdAndUpdate(recordId, {
      $inc: { likeCount: increment },
    });
  }
}
