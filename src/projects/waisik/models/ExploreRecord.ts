/**
 * 探店笔记数据模型
 *
 * 定义探店笔记的 Mongoose Schema 和模型
 * 采用混合模式：保留关联关系 + 快照冗余字段，平衡查询性能和数据一致性
 */

import { Schema, Document, Model, Connection, Types } from 'mongoose';
import type { ILocation, RecordStatus } from '../types/common.types';

/**
 * 探店笔记文档接口
 */
export interface IExploreRecordDocument extends Document {
  // 关联（用于查询和聚合）
  shop: Schema.Types.ObjectId;
  user: Schema.Types.ObjectId;
  // 快照（冗余，用于列表展示，避免 JOIN）
  restaurantName: string;
  restaurantAddress: string;
  userName: string;
  userAvatar: string;
  // 探店内容
  foodName?: string;
  rating: number;
  images: string[];
  tags: string[];
  content?: string;
  price?: number;
  location?: ILocation;
  // 统计
  likeCount: number;
  commentCount: number;
  viewCount: number;
  // 时间和状态
  visitDate?: Date;
  status: RecordStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 探店笔记模型接口
 */
export interface IExploreRecordModel extends Model<IExploreRecordDocument> {
  findByShop(shopId: string, limit?: number): Promise<IExploreRecordDocument[]>;
  findByUser(userId: string, limit?: number): Promise<IExploreRecordDocument[]>;
}

/**
 * 探店笔记 Schema
 */
const exploreRecordSchema = new Schema<IExploreRecordDocument>(
  {
    // ============ 关联字段 ============

    // 店铺 ID（关联 Shop）
    shop: {
      type: Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },

    // 用户 ID（关联 User）
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ============ 快照字段（冗余） ============

    // 店铺名称（快照）
    restaurantName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    // 店铺地址（快照）
    restaurantAddress: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    // 用户昵称（快照）
    userName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    // 用户头像（快照）
    userAvatar: {
      type: String,
      required: true,
    },

    // ============ 探店内容 ============

    // 菜品名称
    foodName: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    // 评分（1-5 分）
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    // 图片列表
    images: {
      type: [String],
      required: true,
      validate: {
        validator: (v: string[]) => v.length >= 1 && v.length <= 9,
        message: '图片数量必须在 1-9 张之间',
      },
    },

    // 标签列表
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 10,
        message: '标签数量不能超过 10 个',
      },
    },

    // 文字内容
    content: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    // 消费金额
    price: {
      type: Number,
      min: 0,
    },

    // 地理位置
    location: {
      latitude: Number,
      longitude: Number,
      address: String,
    },

    // ============ 统计 ============

    // 点赞数量
    likeCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 评论数量
    commentCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 浏览量
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ============ 时间和状态 ============

    // 探店日期
    visitDate: {
      type: Date,
    },

    // 状态
    status: {
      type: String,
      enum: ['published', 'draft', 'deleted'],
      default: 'published',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============ 索引 ============

// 店铺 + 创建时间复合索引（查询某店铺的笔记）
exploreRecordSchema.index({ shop: 1, createdAt: -1 });

// 用户 + 创建时间复合索引（查询某用户的笔记）
exploreRecordSchema.index({ user: 1, createdAt: -1 });

// 状态 + 创建时间复合索引（查询已发布的笔记）
exploreRecordSchema.index({ status: 1, createdAt: -1 });

// 标签索引（查询包含某标签的笔记）
exploreRecordSchema.index({ tags: 1 });

// 评分索引
exploreRecordSchema.index({ rating: -1 });

// 点赞数索引（热门排序）
exploreRecordSchema.index({ likeCount: -1 });

// 文本搜索索引（店铺名称、菜品名称、内容、标签）
exploreRecordSchema.index({ restaurantName: 'text', foodName: 'text', content: 'text', tags: 'text' });

// ============ 静态方法 ============

/**
 * 查找某店铺的笔记
 * @param shopId - 店铺 ID
 * @param limit - 返回数量限制
 */
exploreRecordSchema.statics.findByShop = function (
  shopId: string,
  limit: number = 20
) {
  return this.find({
    shop: new Types.ObjectId(shopId),
    status: 'published',
  } as any)
    .sort({ createdAt: -1 })
    .limit(limit);
};

/**
 * 查找某用户的笔记
 * @param userId - 用户 ID
 * @param limit - 返回数量限制
 */
exploreRecordSchema.statics.findByUser = function (
  userId: string,
  limit: number = 20
) {
  return this.find({
    user: new Types.ObjectId(userId),
    status: { $in: ['published', 'draft'] },
  } as any)
    .sort({ createdAt: -1 })
    .limit(limit);
};

/**
 * 创建探店笔记模型工厂函数
 * @param connection - 数据库连接
 * @returns ExploreRecord 模型
 */
export function createExploreRecordModel(connection: Connection): IExploreRecordModel {
  return connection.model<IExploreRecordDocument, IExploreRecordModel>(
    'ExploreRecord',
    exploreRecordSchema,
    'explore_records'
  );
}

/**
 * 获取探店笔记模型
 * @param connection - 数据库连接
 * @returns ExploreRecord 模型
 */
export function getExploreRecordModel(connection: Connection): IExploreRecordModel {
  if (connection.models.ExploreRecord) {
    return connection.models.ExploreRecord as IExploreRecordModel;
  }
  return createExploreRecordModel(connection);
}
