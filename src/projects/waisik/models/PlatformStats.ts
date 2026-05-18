/**
 * 平台统计数据模型
 *
 * 定义平台全局统计数据的 Mongoose Schema 和模型
 * 用于存储每日计算的平台级统计数据，支持数据可视化
 */

import { Schema, Document, Model, Connection } from 'mongoose';

/**
 * 平台统计文档接口
 */
export interface IPlatformStatsDocument extends Document {
  date: Date; // 统计日期

  // 平台概览
  overview: {
    totalUsers: number; // 总用户数
    activeUsers: number; // 活跃用户数（30 天）
    totalShops: number; // 总店铺数
    totalRecords: number; // 总笔记数
    totalComments: number; // 总评论数
    totalLikes: number; // 总点赞数
    totalFavorites: number; // 总收藏数
  };

  // 增长趋势（最近 12 个月）
  growthTrend: {
    monthly: Array<{
      month: string; // 月份（如 '2026-01'）
      newUsers: number; // 新增用户数
      newRecords: number; // 新增笔记数
      newShops: number; // 新增店铺数
    }>;
  };

  // 热门分类排行
  topCategories: Array<{
    categoryId: Schema.Types.ObjectId;
    categoryName: string;
    shopCount: number; // 店铺数
    recordCount: number; // 笔记数
  }>;

  // 热门店铺排行 Top 50
  topShops: Array<{
    shopId: Schema.Types.ObjectId;
    shopName: string;
    recordCount: number;
    likeCount: number;
    favoriteCount: number;
    hotScore: number; // 热度分数
  }>;

  // 热门笔记排行 Top 50
  topRecords: Array<{
    recordId: Schema.Types.ObjectId;
    title: string;
    likeCount: number;
    commentCount: number;
    favoriteCount: number;
    viewCount: number;
    hotScore: number; // 热度分数
  }>;

  // 活跃用户排行 Top 50
  topUsers: Array<{
    userId: Schema.Types.ObjectId;
    nickname: string;
    recordCount: number;
    followerCount: number;
    totalLikes: number;
    influenceScore: number; // 影响力分数
  }>;

  // 城市分布
  cityDistribution: Array<{
    city: string;
    shopCount: number;
    recordCount: number;
  }>;

  // 价格分布
  priceDistribution: Array<{
    range: string; // 价格区间（如 '0-50'）
    count: number;
  }>;

  // 热门标签 Top 50
  topTags: Array<{
    tag: string;
    count: number;
  }>;

  createdAt: Date;
  updatedAt: Date;
}

/**
 * 平台统计模型接口
 */
export interface IPlatformStatsModel extends Model<IPlatformStatsDocument> {
  findLatest(): Promise<IPlatformStatsDocument | null>;
}

/**
 * 平台统计 Schema
 */
const platformStatsSchema = new Schema<IPlatformStatsDocument>(
  {
    date: {
      type: Date,
      required: true,
      unique: true,
      index: true,
    },

    overview: {
      totalUsers: { type: Number, default: 0 },
      activeUsers: { type: Number, default: 0 },
      totalShops: { type: Number, default: 0 },
      totalRecords: { type: Number, default: 0 },
      totalComments: { type: Number, default: 0 },
      totalLikes: { type: Number, default: 0 },
      totalFavorites: { type: Number, default: 0 },
    },

    growthTrend: {
      monthly: [
        {
          month: String,
          newUsers: Number,
          newRecords: Number,
          newShops: Number,
        },
      ],
    },

    topCategories: [
      {
        categoryId: Schema.Types.ObjectId,
        categoryName: String,
        shopCount: Number,
        recordCount: Number,
      },
    ],

    topShops: [
      {
        shopId: Schema.Types.ObjectId,
        shopName: String,
        recordCount: Number,
        likeCount: Number,
        favoriteCount: Number,
        hotScore: Number,
      },
    ],

    topRecords: [
      {
        recordId: Schema.Types.ObjectId,
        title: String,
        likeCount: Number,
        commentCount: Number,
        favoriteCount: Number,
        viewCount: Number,
        hotScore: Number,
      },
    ],

    topUsers: [
      {
        userId: Schema.Types.ObjectId,
        nickname: String,
        recordCount: Number,
        followerCount: Number,
        totalLikes: Number,
        influenceScore: Number,
      },
    ],

    cityDistribution: [
      {
        city: String,
        shopCount: Number,
        recordCount: Number,
      },
    ],

    priceDistribution: [
      {
        range: String,
        count: Number,
      },
    ],

    topTags: [
      {
        tag: String,
        count: Number,
      },
    ],
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============ 索引 ============

// 日期唯一索引（已在 Schema 中定义）
platformStatsSchema.index({ date: -1 }, { unique: true });

// ============ 静态方法 ============

/**
 * 查找最新的平台统计数据
 */
platformStatsSchema.statics.findLatest = function (): Promise<IPlatformStatsDocument | null> {
  return this.findOne().sort({ date: -1 }).limit(1);
};

/**
 * 创建平台统计模型工厂函数
 * @param connection - 数据库连接
 * @returns PlatformStats 模型
 */
export function createPlatformStatsModel(connection: Connection): IPlatformStatsModel {
  return connection.model<IPlatformStatsDocument, IPlatformStatsModel>(
    'PlatformStats',
    platformStatsSchema,
    'platform_stats'
  );
}

/**
 * 获取平台统计模型
 * @param connection - 数据库连接
 * @returns PlatformStats 模型
 */
export function getPlatformStatsModel(connection: Connection): IPlatformStatsModel {
  if (connection.models.PlatformStats) {
    return connection.models.PlatformStats as IPlatformStatsModel;
  }
  return createPlatformStatsModel(connection);
}
