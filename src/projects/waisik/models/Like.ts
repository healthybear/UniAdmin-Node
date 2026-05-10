/**
 * 点赞数据模型
 *
 * 定义用户点赞的 Mongoose Schema 和模型
 * 支持对店铺和探店笔记的点赞，使用唯一索引防止重复点赞
 */

import { Schema, Document, Model, Connection, Types } from 'mongoose';

/**
 * 点赞目标类型
 */
export type LikeTargetType = 'shop' | 'explore_record';

/**
 * 点赞文档接口
 */
export interface ILikeDocument extends Document {
  user: Schema.Types.ObjectId;
  targetType: LikeTargetType;
  targetId: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 点赞模型接口
 */
export interface ILikeModel extends Model<ILikeDocument> {
  checkLike(userId: string, targetType: LikeTargetType, targetId: string): Promise<boolean>;
  countByTarget(targetType: LikeTargetType, targetId: string): Promise<number>;
}

/**
 * 点赞 Schema
 */
const likeSchema = new Schema<ILikeDocument>(
  {
    // 用户 ID
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // 目标类型（店铺或探店笔记）
    targetType: {
      type: String,
      enum: ['shop', 'explore_record'],
      required: true,
    },

    // 目标 ID
    targetId: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: 'targetType',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============ 索引 ============

// 用户 + 目标类型 + 目标 ID 唯一索引（防止重复点赞）
likeSchema.index({ user: 1, targetType: 1, targetId: 1 }, { unique: true });

// 目标类型 + 目标 ID 索引（统计某对象的点赞数）
likeSchema.index({ targetType: 1, targetId: 1 });

// 用户 + 创建时间索引（查询用户的点赞历史）
likeSchema.index({ user: 1, createdAt: -1 });

// ============ 静态方法 ============

/**
 * 检查用户是否点赞了某对象
 * @param userId - 用户 ID
 * @param targetType - 目标类型
 * @param targetId - 目标 ID
 */
likeSchema.statics.checkLike = async function (
  userId: string,
  targetType: LikeTargetType,
  targetId: string
): Promise<boolean> {
  const like = await this.findOne({
    user: new Types.ObjectId(userId),
    targetType,
    targetId: new Types.ObjectId(targetId)
  } as any);
  return !!like;
};

/**
 * 统计某对象的点赞数
 * @param targetType - 目标类型
 * @param targetId - 目标 ID
 */
likeSchema.statics.countByTarget = function (
  targetType: LikeTargetType,
  targetId: string
): Promise<number> {
  return this.countDocuments({
    targetType,
    targetId: new Types.ObjectId(targetId)
  } as any);
};

/**
 * 创建点赞模型工厂函数
 * @param connection - 数据库连接
 * @returns Like 模型
 */
export function createLikeModel(connection: Connection): ILikeModel {
  return connection.model<ILikeDocument, ILikeModel>('Like', likeSchema);
}

/**
 * 获取点赞模型
 * @param connection - 数据库连接
 * @returns Like 模型
 */
export function getLikeModel(connection: Connection): ILikeModel {
  if (connection.models.Like) {
    return connection.models.Like as ILikeModel;
  }
  return createLikeModel(connection);
}
