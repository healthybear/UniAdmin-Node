/**
 * 推荐/发现业务逻辑服务
 *
 * 提供综合推荐流、关注动态、附近内容、热门内容、最新笔记等功能
 */

import { Connection, Types } from 'mongoose';
import { getExploreRecordModel } from '../models/ExploreRecord';
import { getShopModel } from '../models/Shop';
import { getFollowModel } from '../models/Follow';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import { redisManager } from '../../../shared/redis/RedisManager';

/**
 * 推荐服务类
 */
export class ExploreService {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * 综合推荐流（混合多种策略）
   * @param userId - 用户 ID（可选，未登录时为 null）
   * @param lat - 纬度（可选）
   * @param lng - 经度（可选）
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getRecommendedFeed(
    userId: string | null,
    lat?: number,
    lng?: number,
    page: number = 1,
    limit: number = 20
  ): Promise<{ records: any[]; total: number; page: number; limit: number }> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);
    const recordIds = new Set<string>();
    const records: any[] = [];

    // 如果用户已登录，获取关注动态（30%）
    if (userId) {
      const followingRecords = await this.getFollowingFeed(userId, 1, Math.ceil(limit * 0.3));
      followingRecords.records.forEach((record: any) => {
        if (!recordIds.has(record._id.toString())) {
          recordIds.add(record._id.toString());
          records.push(record);
        }
      });
    }

    // 获取热门内容（30%）
    const hotRecords = await this.getHotRecords(1, Math.ceil(limit * 0.3));
    hotRecords.records.forEach((record: any) => {
      if (!recordIds.has(record._id.toString())) {
        recordIds.add(record._id.toString());
        records.push(record);
      }
    });

    // 如果提供了位置，获取附近内容（20%）
    if (lat && lng) {
      const nearbyRecords = await this.getNearbyRecords(lat, lng, 5000, 1, Math.ceil(limit * 0.2));
      nearbyRecords.records.forEach((record: any) => {
        if (!recordIds.has(record._id.toString())) {
          recordIds.add(record._id.toString());
          records.push(record);
        }
      });
    }

    // 获取最新笔记（20%）
    const latestRecords = await this.getLatestRecords(undefined, 1, Math.ceil(limit * 0.2));
    latestRecords.records.forEach((record: any) => {
      if (!recordIds.has(record._id.toString())) {
        recordIds.add(record._id.toString());
        records.push(record);
      }
    });

    // 如果内容不足，补充更多最新笔记
    if (records.length < limit) {
      const additionalRecords = await ExploreRecordModel.find({
        status: 'published',
        _id: { $nin: Array.from(recordIds).map((id) => new Types.ObjectId(id)) },
      })
        .sort({ createdAt: -1 })
        .limit(limit - records.length)
        .populate('user', 'nickname avatarUrl');

      records.push(...additionalRecords);
    }

    // 随机打乱顺序
    const shuffled = records.sort(() => Math.random() - 0.5);

    // 分页
    const skip = (page - 1) * limit;
    const paginatedRecords = shuffled.slice(skip, skip + limit);

    return {
      records: paginatedRecords,
      total: shuffled.length,
      page,
      limit,
    };
  }

  /**
   * 关注动态
   * @param userId - 用户 ID
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getFollowingFeed(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ records: any[]; total: number; page: number; limit: number }> {
    const FollowModel = getFollowModel(this.connection);
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    // 获取关注的用户列表
    const following = await FollowModel.find({
      follower: new Types.ObjectId(userId),
    } as any).select('following');

    const followingIds = following.map((f) => f.following);

    if (followingIds.length === 0) {
      return {
        records: [],
        total: 0,
        page,
        limit,
      };
    }

    const skip = (page - 1) * limit;

    // 查询关注用户的笔记
    const [records, total] = await Promise.all([
      ExploreRecordModel.find({
        user: { $in: followingIds },
        status: 'published',
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'nickname avatarUrl'),
      ExploreRecordModel.countDocuments({
        user: { $in: followingIds },
        status: 'published',
      }),
    ]);

    return {
      records,
      total,
      page,
      limit,
    };
  }

  /**
   * 附近笔记
   * @param lat - 纬度
   * @param lng - 经度
   * @param radius - 搜索半径（米）
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getNearbyRecords(
    lat: number,
    lng: number,
    radius: number = 5000,
    page: number = 1,
    limit: number = 20
  ): Promise<{ records: any[]; total: number; page: number; limit: number }> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    const skip = (page - 1) * limit;

    // 使用地理位置查询
    const records = await ExploreRecordModel.find({
      status: 'published',
      'location.latitude': { $exists: true },
      'location.longitude': { $exists: true },
    })
      .where('location')
      .near({
        center: { coordinates: [lng, lat], type: 'Point' },
        maxDistance: radius,
      })
      .skip(skip)
      .limit(limit)
      .populate('user', 'nickname avatarUrl');

    const total = await ExploreRecordModel.countDocuments({
      status: 'published',
      'location.latitude': { $exists: true },
      'location.longitude': { $exists: true },
    });

    return {
      records,
      total,
      page,
      limit,
    };
  }

  /**
   * 热门笔记
   * @param page - 页码
   * @param limit - 每页数量
   * @param days - 时间范围（天数）
   */
  async getHotRecords(
    page: number = 1,
    limit: number = 20,
    days?: number
  ): Promise<{ records: any[]; total: number; page: number; limit: number }> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    // 生成缓存键
    const cacheKey = `hot_records:page:${page}:limit:${limit}:days:${days || 'all'}`;

    try {
      // 尝试从 Redis 获取缓存
      const redis = redisManager.getClient();
      const cached = await redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      // Redis 不可用时继续执行，不影响业务
      console.warn('Redis cache read failed:', error);
    }

    const skip = (page - 1) * limit;

    const query: any = { status: 'published' };

    // 如果指定了时间范围
    if (days) {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      query.createdAt = { $gte: startDate };
    }

    const [records, total] = await Promise.all([
      ExploreRecordModel.find(query)
        .sort({ likeCount: -1, commentCount: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'nickname avatarUrl'),
      ExploreRecordModel.countDocuments(query),
    ]);

    const result = {
      records,
      total,
      page,
      limit,
    };

    // 缓存结果到 Redis（5 分钟过期）
    try {
      const redis = redisManager.getClient();
      await redis.setex(cacheKey, 300, JSON.stringify(result));
    } catch (error) {
      // Redis 不可用时继续执行，不影响业务
      console.warn('Redis cache write failed:', error);
    }

    return result;
  }

  /**
   * 最新笔记
   * @param categoryId - 分类 ID（可选）
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getLatestRecords(
    categoryId?: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ records: any[]; total: number; page: number; limit: number }> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);
    const ShopModel = getShopModel(this.connection);

    const skip = (page - 1) * limit;

    let query: any = { status: 'published' };

    // 如果指定了分类，需要通过 shop 关联查询
    if (categoryId) {
      const shops = await ShopModel.find({
        category: new Types.ObjectId(categoryId),
        status: 'active',
      }).select('_id');

      const shopIds = shops.map((s) => s._id);
      query.shop = { $in: shopIds };
    }

    const [records, total] = await Promise.all([
      ExploreRecordModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'nickname avatarUrl'),
      ExploreRecordModel.countDocuments(query),
    ]);

    return {
      records,
      total,
      page,
      limit,
    };
  }

  /**
   * 附近店铺
   * @param lat - 纬度
   * @param lng - 经度
   * @param radius - 搜索半径（米）
   * @param limit - 返回数量
   */
  async getNearbyShops(
    lat: number,
    lng: number,
    radius: number = 5000,
    limit: number = 20
  ): Promise<any[]> {
    const ShopModel = getShopModel(this.connection);

    return ShopModel.findNearby(lat, lng, radius, limit);
  }

  /**
   * 热门店铺
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getHotShops(
    page: number = 1,
    limit: number = 20
  ): Promise<{ shops: any[]; total: number; page: number; limit: number }> {
    const ShopModel = getShopModel(this.connection);

    const skip = (page - 1) * limit;

    const [shops, total] = await Promise.all([
      ShopModel.find({ status: 'active' })
        .sort({ favoriteCount: -1, likeCount: -1, reviewCount: -1 })
        .skip(skip)
        .limit(limit)
        .populate('category', 'name'),
      ShopModel.countDocuments({ status: 'active' }),
    ]);

    return {
      shops,
      total,
      page,
      limit,
    };
  }
}
