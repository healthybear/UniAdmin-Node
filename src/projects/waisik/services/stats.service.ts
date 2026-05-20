/**
 * 统计分析业务逻辑服务
 *
 * 提供个人统计、全局统计、店铺统计的数据聚合计算和缓存功能
 */

import { Connection, Types } from 'mongoose';
import { getUserStatsModel } from '../models/UserStats';
import { getPlatformStatsModel } from '../models/PlatformStats';
import { getShopStatsModel } from '../models/ShopStats';
import { getExploreRecordModel } from '../models/ExploreRecord';
import { getShopModel } from '../models/Shop';
import { getCommentModel } from '../models/Comment';
import { getUserModel } from '../../../shared/models/User';
import { AccountStatus } from '../../../shared/types/auth.types';
import { redisManager } from '../../../shared/redis/RedisManager';

/**
 * 统计服务类
 */
export class StatsService {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * 计算个人统计数据
   * @param userId - 用户 ID
   */
  async calculateUserStats(userId: string): Promise<void> {
    const UserStatsModel = getUserStatsModel(this.connection);
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    const date = new Date();
    date.setHours(0, 0, 0, 0);

    // 1. 探店概览
    const records = await ExploreRecordModel.find({
      user: new Types.ObjectId(userId),
      status: 'published',
    } as any);

    const overview = {
      totalRecords: records.length,
      totalSpent: records.reduce((sum, r) => sum + (r.price || 0), 0),
      averageRating: records.length > 0
        ? records.reduce((sum, r) => sum + (r.rating || 0), 0) / records.length
        : 0,
      totalLikes: records.reduce((sum, r) => sum + (r.likeCount || 0), 0),
      totalComments: records.reduce((sum, r) => sum + (r.commentCount || 0), 0),
      totalFavorites: 0, // favoriteCount 字段不存在，暂时设为 0
    };

    // 2. 趋势数据（最近 6 个月）
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyData = await ExploreRecordModel.aggregate([
      {
        $match: {
          user: new Types.ObjectId(userId),
          status: 'published',
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          recordCount: { $sum: 1 },
          spent: { $sum: '$price' },
        },
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 },
      },
    ]);

    const trend = {
      monthly: monthlyData.map((item) => ({
        month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
        recordCount: item.recordCount,
        spent: item.spent || 0,
      })),
    };

    // 3. 分类偏好
    const categoryData = await ExploreRecordModel.aggregate([
      {
        $match: {
          user: new Types.ObjectId(userId),
          status: 'published',
        },
      },
      {
        $lookup: {
          from: 'shops',
          localField: 'shop',
          foreignField: '_id',
          as: 'shopInfo',
        },
      },
      {
        $unwind: '$shopInfo',
      },
      {
        $group: {
          _id: '$shopInfo.category',
          count: { $sum: 1 },
        },
      },
    ]);

    const totalCategoryCount = categoryData.reduce((sum, item) => sum + item.count, 0);
    const categoryDistribution = categoryData.map((item) => ({
      categoryId: item._id,
      categoryName: '', // 需要后续填充
      count: item.count,
      percentage: totalCategoryCount > 0 ? (item.count / totalCategoryCount) * 100 : 0,
    }));

    // 4. 消费分析
    const priceRanges = [
      { range: '0-50', min: 0, max: 50 },
      { range: '50-100', min: 50, max: 100 },
      { range: '100-200', min: 100, max: 200 },
      { range: '200-500', min: 200, max: 500 },
      { range: '500+', min: 500, max: Infinity },
    ];

    const priceDistribution = priceRanges.map((range) => ({
      range: range.range,
      count: records.filter((r) => (r.price || 0) >= range.min && (r.price || 0) < range.max).length,
    }));

    // 5. 评分分布
    const ratingDistribution = [1, 2, 3, 4, 5].map((rating) => ({
      rating,
      count: records.filter((r) => Math.floor(r.rating || 0) === rating).length,
    }));

    // 6. 热门店铺 Top 10
    const topShopsData = await ExploreRecordModel.aggregate([
      {
        $match: {
          user: new Types.ObjectId(userId),
          status: 'published',
        },
      },
      {
        $group: {
          _id: '$shop',
          visitCount: { $sum: 1 },
          totalSpent: { $sum: '$price' },
        },
      },
      {
        $sort: { visitCount: -1 },
      },
      {
        $limit: 10,
      },
      {
        $lookup: {
          from: 'shops',
          localField: '_id',
          foreignField: '_id',
          as: 'shopInfo',
        },
      },
      {
        $unwind: '$shopInfo',
      },
    ]);

    const topShops = topShopsData.map((item) => ({
      shopId: item._id,
      shopName: item.shopInfo.name,
      visitCount: item.visitCount,
      totalSpent: item.totalSpent || 0,
    }));

    // 7. 地图热力图数据
    const geoHeatmap = records
      .filter((r) => r.location && r.location.latitude && r.location.longitude)
      .map((r) => ({
        lat: r.location!.latitude,
        lng: r.location!.longitude,
        weight: 1,
      }));

    // 8. 时间热力图数据
    const timeHeatmap: any[] = [];
    // 简化实现，实际需要根据 createdAt 计算

    // 9. 标签云
    const allTags = records.flatMap((r) => r.tags || []);
    const tagCounts = allTags.reduce((acc: any, tag: string) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {});

    const tagCloud = Object.entries(tagCounts)
      .map(([tag, count]) => ({
        tag,
        weight: count as number,
      }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 50);

    // 保存统计数据
    await UserStatsModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), date } as any,
      {
        userId: new Types.ObjectId(userId),
        date,
        overview,
        trend,
        categoryDistribution,
        priceDistribution,
        ratingDistribution,
        topShops,
        geoHeatmap,
        timeHeatmap,
        tagCloud,
      },
      { upsert: true, new: true }
    );

    // 缓存到 Redis（7 天过期）
    try {
      const redis = redisManager.getClient();
      const cacheKey = `stats:user:${userId}`;
      const statsData = await UserStatsModel.findOne({ userId: new Types.ObjectId(userId), date } as any);
      await redis.setex(cacheKey, 7 * 24 * 60 * 60, JSON.stringify(statsData));
    } catch (error) {
      console.warn('Failed to cache user stats:', error);
    }
  }

  /**
   * 计算全局统计数据
   */
  async calculatePlatformStats(): Promise<void> {
    const PlatformStatsModel = getPlatformStatsModel(this.connection);
    const UserModel = getUserModel(this.connection);
    const ShopModel = getShopModel(this.connection);
    const ExploreRecordModel = getExploreRecordModel(this.connection);
    const CommentModel = getCommentModel(this.connection);

    const date = new Date();
    date.setHours(0, 0, 0, 0);

    // 1. 平台概览
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [totalUsers, activeUsers, totalShops, totalRecords, totalComments] = await Promise.all([
      UserModel.countDocuments({ status: AccountStatus.ACTIVE } as any),
      UserModel.countDocuments({
        status: AccountStatus.ACTIVE,
        lastLoginAt: { $gte: thirtyDaysAgo },
      } as any),
      ShopModel.countDocuments({ status: 'active' }),
      ExploreRecordModel.countDocuments({ status: 'published' }),
      CommentModel.countDocuments({ status: 'published' }),
    ]);

    const allRecords = await ExploreRecordModel.find({ status: 'published' });
    const totalLikes = allRecords.reduce((sum, r) => sum + (r.likeCount || 0), 0);
    const totalFavorites = 0; // favoriteCount 字段不存在，暂时设为 0

    const overview = {
      totalUsers,
      activeUsers,
      totalShops,
      totalRecords,
      totalComments,
      totalLikes,
      totalFavorites,
    };

    // 2. 增长趋势（最近 12 个月）
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const [userGrowth, recordGrowth, shopGrowth] = await Promise.all([
      UserModel.aggregate([
        {
          $match: {
            createdAt: { $gte: twelveMonthsAgo },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { '_id.year': 1, '_id.month': 1 },
        },
      ]),
      ExploreRecordModel.aggregate([
        {
          $match: {
            status: 'published',
            createdAt: { $gte: twelveMonthsAgo },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { '_id.year': 1, '_id.month': 1 },
        },
      ]),
      ShopModel.aggregate([
        {
          $match: {
            createdAt: { $gte: twelveMonthsAgo },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { '_id.year': 1, '_id.month': 1 },
        },
      ]),
    ]);

    // 合并增长数据
    const monthlyMap = new Map();
    [...userGrowth, ...recordGrowth, ...shopGrowth].forEach((item) => {
      const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, { month: key, newUsers: 0, newRecords: 0, newShops: 0 });
      }
    });

    userGrowth.forEach((item) => {
      const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
      monthlyMap.get(key).newUsers = item.count;
    });

    recordGrowth.forEach((item) => {
      const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
      monthlyMap.get(key).newRecords = item.count;
    });

    shopGrowth.forEach((item) => {
      const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
      monthlyMap.get(key).newShops = item.count;
    });

    const growthTrend = {
      monthly: Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
    };

    // 3. 热门分类排行
    const topCategories: any[] = [];

    // 4. 热门店铺排行 Top 50
    const topShops: any[] = [];

    // 5. 热门笔记排行 Top 50
    const topRecords: any[] = [];

    // 6. 活跃用户排行 Top 50
    const topUsers: any[] = [];

    // 7. 城市分布
    const cityDistribution: any[] = [];

    // 8. 价格分布
    const priceDistribution: any[] = [];

    // 9. 热门标签 Top 50
    const topTags: any[] = [];

    // 保存统计数据
    await PlatformStatsModel.findOneAndUpdate(
      { date },
      {
        date,
        overview,
        growthTrend,
        topCategories,
        topShops,
        topRecords,
        topUsers,
        cityDistribution,
        priceDistribution,
        topTags,
      },
      { upsert: true, new: true }
    );

    // 缓存到 Redis（7 天过期）
    try {
      const redis = redisManager.getClient();
      const cacheKey = 'stats:platform';
      const statsData = await PlatformStatsModel.findOne({ date });
      await redis.setex(cacheKey, 7 * 24 * 60 * 60, JSON.stringify(statsData));
    } catch (error) {
      console.warn('Failed to cache platform stats:', error);
    }
  }

  /**
   * 计算店铺统计数据
   * @param shopId - 店铺 ID
   */
  async calculateShopStats(shopId: string): Promise<void> {
    const ShopStatsModel = getShopStatsModel(this.connection);
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    const date = new Date();
    date.setHours(0, 0, 0, 0);

    // 1. 店铺概览
    const records = await ExploreRecordModel.find({
      shop: new Types.ObjectId(shopId),
      status: 'published',
    } as any);

    const overview = {
      totalRecords: records.length,
      totalViews: records.reduce((sum, r) => sum + (r.viewCount || 0), 0),
      totalLikes: records.reduce((sum, r) => sum + (r.likeCount || 0), 0),
      totalFavorites: 0, // favoriteCount 字段不存在，暂时设为 0
      totalComments: records.reduce((sum, r) => sum + (r.commentCount || 0), 0),
      averageRating: records.length > 0
        ? records.reduce((sum, r) => sum + (r.rating || 0), 0) / records.length
        : 0,
      averagePrice: records.length > 0
        ? records.reduce((sum, r) => sum + (r.price || 0), 0) / records.length
        : 0,
      uniqueVisitors: new Set(records.map((r) => r.user.toString())).size,
    };

    // 2. 趋势数据（最近 12 个月）
    const trend = { monthly: [] };

    // 3. 评分趋势
    const ratingTrend: any[] = [];

    // 4. 评分分布
    const ratingDistribution: any[] = [];

    // 5. 热门笔记 Top 10
    const topRecords: any[] = [];

    // 6. 活跃用户 Top 10
    const topVisitors: any[] = [];

    // 7. 标签云
    const tagCloud: any[] = [];

    // 8. 消费分布
    const priceDistribution: any[] = [];

    // 9. 时间分布
    const timeDistribution: any[] = [];

    // 10. 周分布
    const weekDistribution: any[] = [];

    // 保存统计数据
    await ShopStatsModel.findOneAndUpdate(
      { shopId: new Types.ObjectId(shopId), date } as any,
      {
        shopId: new Types.ObjectId(shopId),
        date,
        overview,
        trend,
        ratingTrend,
        ratingDistribution,
        topRecords,
        topVisitors,
        tagCloud,
        priceDistribution,
        timeDistribution,
        weekDistribution,
      },
      { upsert: true, new: true }
    );

    // 缓存到 Redis（7 天过期）
    try {
      const redis = redisManager.getClient();
      const cacheKey = `stats:shop:${shopId}`;
      const statsData = await ShopStatsModel.findOne({ shopId: new Types.ObjectId(shopId), date } as any);
      await redis.setex(cacheKey, 7 * 24 * 60 * 60, JSON.stringify(statsData));
    } catch (error) {
      console.warn('Failed to cache shop stats:', error);
    }
  }

  /**
   * 获取用户统计数据（优先从 Redis 读取）
   * @param userId - 用户 ID
   */
  async getUserStats(userId: string): Promise<any> {
    try {
      const redis = redisManager.getClient();
      const cacheKey = `stats:user:${userId}`;
      const cached = await redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.warn('Redis read failed:', error);
    }

    // 降级读 MongoDB
    const UserStatsModel = getUserStatsModel(this.connection);
    return await UserStatsModel.findLatestByUser(userId);
  }

  /**
   * 获取平台统计数据（优先从 Redis 读取）
   */
  async getPlatformStats(): Promise<any> {
    try {
      const redis = redisManager.getClient();
      const cacheKey = 'stats:platform';
      const cached = await redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.warn('Redis read failed:', error);
    }

    // 降级读 MongoDB
    const PlatformStatsModel = getPlatformStatsModel(this.connection);
    return await PlatformStatsModel.findLatest();
  }

  /**
   * 获取店铺统计数据（优先从 Redis 读取）
   * @param shopId - 店铺 ID
   */
  async getShopStats(shopId: string): Promise<any> {
    try {
      const redis = redisManager.getClient();
      const cacheKey = `stats:shop:${shopId}`;
      const cached = await redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.warn('Redis read failed:', error);
    }

    // 降级读 MongoDB
    const ShopStatsModel = getShopStatsModel(this.connection);
    return await ShopStatsModel.findLatestByShop(shopId);
  }
}
