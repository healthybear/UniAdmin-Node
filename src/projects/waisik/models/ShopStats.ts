/**
 * 店铺统计数据模型
 *
 * 定义店铺统计数据的 Mongoose Schema 和模型
 * 用于存储每日计算的店铺级统计数据，支持数据可视化
 */

import { Schema, Document, Model, Connection, Types } from 'mongoose';

/**
 * 店铺统计文档接口
 */
export interface IShopStatsDocument extends Document {
  shopId: Schema.Types.ObjectId; // 店铺 ID
  date: Date; // 统计日期

  // 店铺概览
  overview: {
    totalRecords: number; // 总笔记数
    totalViews: number; // 总浏览量
    totalLikes: number; // 总点赞数
    totalFavorites: number; // 总收藏数
    totalComments: number; // 总评论数
    averageRating: number; // 平均评分
    averagePrice: number; // 平均消费
    uniqueVisitors: number; // 独立探店用户数
  };

  // 趋势数据（最近 12 个月）
  trend: {
    monthly: Array<{
      month: string; // 月份（如 '2026-01'）
      recordCount: number; // 笔记数
      viewCount: number; // 浏览量
      likeCount: number; // 点赞数
      favoriteCount: number; // 收藏数
      averageRating: number; // 平均评分
    }>;
  };

  // 评分趋势（最近 12 个月）
  ratingTrend: Array<{
    month: string; // 月份（如 '2026-01'）
    averageRating: number; // 平均评分
  }>;

  // 评分分布
  ratingDistribution: Array<{
    rating: number; // 1-5 星
    count: number;
    percentage: number;
  }>;

  // 热门笔记 Top 10
  topRecords: Array<{
    recordId: Schema.Types.ObjectId;
    title: string;
    likeCount: number;
    commentCount: number;
    favoriteCount: number;
    viewCount: number;
    hotScore: number; // 热度分数
  }>;

  // 活跃用户 Top 10
  topVisitors: Array<{
    userId: Schema.Types.ObjectId;
    nickname: string;
    visitCount: number; // 来过次数
    totalSpent: number; // 总消费
    averageRating: number; // 平均评分
  }>;

  // 标签云
  tagCloud: Array<{
    tag: string;
    weight: number;
  }>;

  // 消费分布
  priceDistribution: Array<{
    range: string; // 价格区间（如 '0-50'）
    count: number;
  }>;

  // 时间分布（一天内的时间段）
  timeDistribution: Array<{
    timeSlot: string; // 'breakfast' | 'lunch' | 'dinner' | 'latenight'
    count: number;
  }>;

  // 周分布（一周内的天数）
  weekDistribution: Array<{
    day: number; // 0-6（周一到周日）
    count: number;
  }>;

  createdAt: Date;
  updatedAt: Date;
}

/**
 * 店铺统计模型接口
 */
export interface IShopStatsModel extends Model<IShopStatsDocument> {
  findLatestByShop(shopId: string): Promise<IShopStatsDocument | null>;
}

/**
 * 店铺统计 Schema
 */
const shopStatsSchema = new Schema<IShopStatsDocument>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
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
      totalViews: { type: Number, default: 0 },
      totalLikes: { type: Number, default: 0 },
      totalFavorites: { type: Number, default: 0 },
      totalComments: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0 },
      averagePrice: { type: Number, default: 0 },
      uniqueVisitors: { type: Number, default: 0 },
    },

    trend: {
      monthly: [
        {
          month: String,
          recordCount: Number,
          viewCount: Number,
          likeCount: Number,
          favoriteCount: Number,
          averageRating: Number,
        },
      ],
    },

    ratingTrend: [
      {
        month: String,
        averageRating: Number,
      },
    ],

    ratingDistribution: [
      {
        rating: Number,
        count: Number,
        percentage: Number,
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

    topVisitors: [
      {
        userId: Schema.Types.ObjectId,
        nickname: String,
        visitCount: Number,
        totalSpent: Number,
        averageRating: Number,
      },
    ],

    tagCloud: [
      {
        tag: String,
        weight: Number,
      },
    ],

    priceDistribution: [
      {
        range: String,
        count: Number,
      },
    ],

    timeDistribution: [
      {
        timeSlot: String,
        count: Number,
      },
    ],

    weekDistribution: [
      {
        day: Number,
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

// 店铺 + 日期唯一索引
shopStatsSchema.index({ shopId: 1, date: -1 }, { unique: true });

// ============ 静态方法 ============

/**
 * 查找店铺最新的统计数据
 * @param shopId - 店铺 ID
 */
shopStatsSchema.statics.findLatestByShop = function (
  shopId: string
): Promise<IShopStatsDocument | null> {
  return this.findOne({
    shopId: new Types.ObjectId(shopId),
  } as any)
    .sort({ date: -1 })
    .limit(1);
};

/**
 * 创建店铺统计模型工厂函数
 * @param connection - 数据库连接
 * @returns ShopStats 模型
 */
export function createShopStatsModel(connection: Connection): IShopStatsModel {
  return connection.model<IShopStatsDocument, IShopStatsModel>(
    'ShopStats',
    shopStatsSchema,
    'shop_stats'
  );
}

/**
 * 获取店铺统计模型
 * @param connection - 数据库连接
 * @returns ShopStats 模型
 */
export function getShopStatsModel(connection: Connection): IShopStatsModel {
  if (connection.models.ShopStats) {
    return connection.models.ShopStats as IShopStatsModel;
  }
  return createShopStatsModel(connection);
}
