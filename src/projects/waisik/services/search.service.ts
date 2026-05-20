/**
 * 搜索业务逻辑服务
 *
 * 提供全局搜索、店铺搜索、笔记搜索、用户搜索等功能
 * 使用 MongoDB Text Index 实现全文搜索
 */

import { Connection, Types } from 'mongoose';
import { getExploreRecordModel } from '../models/ExploreRecord';
import { getShopModel } from '../models/Shop';
import { getUserModel } from '../../../shared/models/User';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import { redisManager } from '../../../shared/redis/RedisManager';

/**
 * 搜索服务类
 */
export class SearchService {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * 全局搜索（店铺、笔记、用户）
   * @param keyword - 搜索关键词
   * @param page - 页码
   * @param limit - 每页数量
   */
  async globalSearch(
    keyword: string,
    _page: number = 1,
    _limit: number = 20
  ): Promise<{
    shops: any[];
    records: any[];
    users: any[];
    total: number;
  }> {
    // 验证关键词
    if (!keyword || keyword.trim().length < 2) {
      throw new BusinessError({ code: ERROR_CODES.VALIDATION_ERROR, message: '搜索关键词至少 2 个字符' });
    }

    const trimmedKeyword = keyword.trim();

    // 并行搜索店铺、笔记、用户
    const [shops, records, users] = await Promise.all([
      this.searchShops(trimmedKeyword, 1, 5),
      this.searchRecords(trimmedKeyword, 1, 10),
      this.searchUsers(trimmedKeyword, 1, 5),
    ]);

    return {
      shops: shops.shops,
      records: records.records,
      users: users.users,
      total: shops.total + records.total + users.total,
    };
  }

  /**
   * 搜索店铺
   * @param keyword - 搜索关键词
   * @param page - 页码
   * @param limit - 每页数量
   * @param categoryId - 分类 ID（可选）
   */
  async searchShops(
    keyword: string,
    page: number = 1,
    limit: number = 20,
    categoryId?: string
  ): Promise<{ shops: any[]; total: number; page: number; limit: number }> {
    const ShopModel = getShopModel(this.connection);

    // 验证关键词
    if (!keyword || keyword.trim().length < 2) {
      throw new BusinessError({ code: ERROR_CODES.VALIDATION_ERROR, message: '搜索关键词至少 2 个字符' });
    }

    // 生成缓存键
    const cacheKey = `search:shops:${keyword}:${page}:${limit}:${categoryId || 'all'}`;

    try {
      // 尝试从 Redis 获取缓存
      const redis = redisManager.getClient();
      const cached = await redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.warn('Redis cache read failed:', error);
    }

    const skip = (page - 1) * limit;

    const query: any = {
      $text: { $search: keyword.trim() },
      status: 'active',
    };

    // 如果指定了分类
    if (categoryId) {
      query.category = new Types.ObjectId(categoryId);
    }

    const [shops, total] = await Promise.all([
      ShopModel.find(query, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' } })
        .skip(skip)
        .limit(limit)
        .populate('category', 'name'),
      ShopModel.countDocuments(query),
    ]);

    const result = {
      shops,
      total,
      page,
      limit,
    };

    // 缓存结果到 Redis（5 分钟过期）
    try {
      const redis = redisManager.getClient();
      await redis.setex(cacheKey, 300, JSON.stringify(result));
    } catch (error) {
      console.warn('Redis cache write failed:', error);
    }

    return result;
  }

  /**
   * 搜索探店笔记
   * @param keyword - 搜索关键词
   * @param page - 页码
   * @param limit - 每页数量
   * @param minRating - 最低评分（可选）
   */
  async searchRecords(
    keyword: string,
    page: number = 1,
    limit: number = 20,
    minRating?: number
  ): Promise<{ records: any[]; total: number; page: number; limit: number }> {
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    // 验证关键词
    if (!keyword || keyword.trim().length < 2) {
      throw new BusinessError({ code: ERROR_CODES.VALIDATION_ERROR, message: '搜索关键词至少 2 个字符' });
    }

    // 生成缓存键
    const cacheKey = `search:records:${keyword}:${page}:${limit}:${minRating || 'all'}`;

    try {
      // 尝试从 Redis 获取缓存
      const redis = redisManager.getClient();
      const cached = await redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.warn('Redis cache read failed:', error);
    }

    const skip = (page - 1) * limit;

    const query: any = {
      $text: { $search: keyword.trim() },
      status: 'published',
    };

    // 如果指定了最低评分
    if (minRating) {
      query.rating = { $gte: minRating };
    }

    const [records, total] = await Promise.all([
      ExploreRecordModel.find(query, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' } })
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
      console.warn('Redis cache write failed:', error);
    }

    return result;
  }

  /**
   * 搜索用户
   * @param keyword - 搜索关键词
   * @param page - 页码
   * @param limit - 每页数量
   */
  async searchUsers(
    keyword: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ users: any[]; total: number; page: number; limit: number }> {
    const UserModel = getUserModel(this.connection);

    // 验证关键词
    if (!keyword || keyword.trim().length < 2) {
      throw new BusinessError({ code: ERROR_CODES.VALIDATION_ERROR, message: '搜索关键词至少 2 个字符' });
    }

    // 生成缓存键
    const cacheKey = `search:users:${keyword}:${page}:${limit}`;

    try {
      // 尝试从 Redis 获取缓存
      const redis = redisManager.getClient();
      const cached = await redis.get(cacheKey);

      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.warn('Redis cache read failed:', error);
    }

    const skip = (page - 1) * limit;

    const query: any = {
      $text: { $search: keyword.trim() },
      status: 'active',
    };

    const [users, total] = await Promise.all([
      UserModel.find(query, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' }, followerCount: -1 })
        .skip(skip)
        .limit(limit)
        .select('nickname avatarUrl followerCount followingCount recordCount'),
      UserModel.countDocuments(query),
    ]);

    const result = {
      users,
      total,
      page,
      limit,
    };

    // 缓存结果到 Redis（5 分钟过期）
    try {
      const redis = redisManager.getClient();
      await redis.setex(cacheKey, 300, JSON.stringify(result));
    } catch (error) {
      console.warn('Redis cache write failed:', error);
    }

    return result;
  }

  /**
   * 获取热门搜索词
   * @param limit - 返回数量
   */
  async getHotKeywords(limit: number = 10): Promise<string[]> {
    try {
      const redis = redisManager.getClient();
      const key = 'hot_keywords';

      // 获取热门搜索词（按搜索次数倒序）
      const keywords = await redis.zrevrange(key, 0, limit - 1);

      return keywords;
    } catch (error) {
      console.warn('Failed to get hot keywords:', error);
      return [];
    }
  }

  /**
   * 记录搜索历史
   * @param userId - 用户 ID
   * @param keyword - 搜索关键词
   */
  async recordSearchHistory(userId: string, keyword: string): Promise<void> {
    if (!keyword || keyword.trim().length < 2) {
      return;
    }

    const trimmedKeyword = keyword.trim();

    try {
      const redis = redisManager.getClient();

      // 1. 添加到用户搜索历史列表（最多保留 20 条）
      const userKey = `search_history:user:${userId}`;
      await redis.lpush(userKey, trimmedKeyword);
      await redis.ltrim(userKey, 0, 19);
      await redis.expire(userKey, 30 * 24 * 60 * 60); // 30 天过期

      // 2. 增加热门搜索词计数
      const hotKey = 'hot_keywords';
      await redis.zincrby(hotKey, 1, trimmedKeyword);

      // 3. 设置热门搜索词过期时间（7 天）
      await redis.expire(hotKey, 7 * 24 * 60 * 60);
    } catch (error) {
      // Redis 不可用时不影响业务
      console.warn('Failed to record search history:', error);
    }
  }

  /**
   * 获取用户搜索历史
   * @param userId - 用户 ID
   * @param limit - 返回数量
   */
  async getUserSearchHistory(userId: string, limit: number = 10): Promise<string[]> {
    try {
      const redis = redisManager.getClient();
      const key = `search_history:user:${userId}`;

      const history = await redis.lrange(key, 0, limit - 1);

      // 去重
      return Array.from(new Set(history));
    } catch (error) {
      console.warn('Failed to get search history:', error);
      return [];
    }
  }

  /**
   * 清空用户搜索历史
   * @param userId - 用户 ID
   */
  async clearUserSearchHistory(userId: string): Promise<void> {
    try {
      const redis = redisManager.getClient();
      const key = `search_history:user:${userId}`;

      await redis.del(key);
    } catch (error) {
      console.warn('Failed to clear search history:', error);
    }
  }
}
