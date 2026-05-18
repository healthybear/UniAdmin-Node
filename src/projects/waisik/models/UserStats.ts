/**
 * 个人统计数据模型
 *
 * 定义用户个人探店统计数据的 Mongoose Schema 和模型
 * 用于存储每日计算的统计数据，支持数据可视化
 */

import { Schema, Document, Model, Connection, Types } from 'mongoose';

/**
 * 个人统计文档接口
 */
export interface IUserStatsDocument extends Document {
  userId: Schema.Types.ObjectId; // 用户 ID
  date: Date; // 统计日期

  // 探店概览
  overview: {
    totalRecords: number; // 总探店次数
    totalSpent: number; // 总消费金额
    averageRating: number; // 平均评分
    totalLikes: number; // 获赞总数
    totalComments: number; // 获评论总数
    totalFavorites: number; // 被收藏总数
  };

  // 趋势数据（最近 6 个月）
  trend: {
    monthly: Array<{
      month: string; // 月份（如 '2026-01'）
      recordCount: number; // 笔记数
      spent: number; // 消费金额
    }>;
  };

  // 分类偏好
  categoryDistribution: Array<{
    categoryId: Schema.Types.ObjectId;
    categoryName: string;
    count: number;
    percentage: number;
  }>;

  // 消费分析
  priceDistribution: Array<{
    range: string; // 价格区间（如 '0-50'）
    count: number;
  }>;

  // 评分分布
  ratingDistribution: Array<{
    rating: number; // 1-5 星
    count: number;
  }>;

  // 热门店铺 Top 10
  topShops: Array<{
    shopId: Schema.Types.ObjectId;
    shopName: string;
    visitCount: number;
    totalSpent: number;
  }>;

  // 地图热力图数据
  geoHeatmap: Array<{
    lat: number;
    lng: number;
    weight: number;
  }>;

  // 时间热力图数据
  timeHeatmap: Array<{
    day: number; // 0-6（周一到周日）
    timeSlot: string; // 'breakfast' | 'lunch' | 'dinner' | 'latenight'
    count: number;
  }>;

  // 标签云
  tagCloud: Array<{
    tag: string;
    weight: number;
  }>;

  createdAt: Date;
  updatedAt: Date;
}

/**
 * 个人统计模型接口
 */
export interface IUserStatsModel extends Model<IUserStatsDocument> {
  findLatestByUser(userId: string): Promise<IUserStatsDocument | null>;
}

/**
 * 个人统计 Schema
 */
const userStatsSchema = new Schema<IUserStatsDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    date: {
      type: Date,
      required: true,
      index: true,
    },

    overview: {
      totalRecords: { type: Number, default: 0 },
      totalSpent: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0 },
      totalLikes: { type: Number, default: 0 },
      totalComments: { type: Number, default: 0 },
      totalFavorites: { type: Number, default: 0 },
    },

    trend: {
      monthly: [
        {
          month: String,
          recordCount: Number,
          spent: Number,
        },
      ],
    },

    categoryDistribution: [
      {
        categoryId: Schema.Types.ObjectId,
        categoryName: String,
        count: Number,
        percentage: Number,
      },
    ],

    priceDistribution: [
      {
        range: String,
        count: Number,
      },
    ],

    ratingDistribution: [
      {
        rating: Number,
        count: Number,
      },
    ],

    topShops: [
      {
        shopId: Schema.Types.ObjectId,
        shopName: String,
        visitCount: Number,
        totalSpent: Number,
      },
    ],

    geoHeatmap: [
      {
        lat: Number,
        lng: Number,
        weight: Number,
      },
    ],

    timeHeatmap: [
      {
        day: Number,
        timeSlot: String,
        count: Number,
      },
    ],

    tagCloud: [
      {
        tag: String,
        weight: Number,
      },
    ],
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============ 索引 ============

// 用户 + 日期唯一索引
userStatsSchema.index({ userId: 1, date: -1 }, { unique: true });

// ============ 静态方法 ============

/**
 * 查找用户最新的统计数据
 * @param userId - 用户 ID
 */
userStatsSchema.statics.findLatestByUser = function (
  userId: string
): Promise<IUserStatsDocument | null> {
  return this.findOne({
    userId: new Types.ObjectId(userId),
  } as any)
    .sort({ date: -1 })
    .limit(1);
};

/**
 * 创建个人统计模型工厂函数
 * @param connection - 数据库连接
 * @returns UserStats 模型
 */
export function createUserStatsModel(connection: Connection): IUserStatsModel {
  return connection.model<IUserStatsDocument, IUserStatsModel>(
    'UserStats',
    userStatsSchema,
    'user_stats'
  );
}

/**
 * 获取个人统计模型
 * @param connection - 数据库连接
 * @returns UserStats 模型
 */
export function getUserStatsModel(connection: Connection): IUserStatsModel {
  if (connection.models.UserStats) {
    return connection.models.UserStats as IUserStatsModel;
  }
  return createUserStatsModel(connection);
}
