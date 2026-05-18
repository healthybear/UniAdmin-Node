/**
 * 关注关系数据模型
 *
 * 定义用户关注关系的 Mongoose Schema 和模型
 * 支持查询粉丝列表、关注列表、关注状态
 */

import { Schema, Document, Model, Connection, Types } from 'mongoose';

/**
 * 关注关系文档接口
 */
export interface IFollowDocument extends Document {
  follower: Schema.Types.ObjectId; // 粉丝用户 ID（谁关注）
  following: Schema.Types.ObjectId; // 被关注用户 ID（被谁关注）
  createdAt: Date; // 关注时间
}

/**
 * 关注关系模型接口
 */
export interface IFollowModel extends Model<IFollowDocument> {
  findFollowers(userId: string, limit?: number): Promise<IFollowDocument[]>;
  findFollowing(userId: string, limit?: number): Promise<IFollowDocument[]>;
  isFollowing(followerId: string, followingId: string): Promise<boolean>;
}

/**
 * 关注关系 Schema
 */
const followSchema = new Schema<IFollowDocument>(
  {
    // 粉丝用户 ID
    follower: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // 被关注用户 ID
    following: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

// ============ 索引 ============

// 唯一索引，防止重复关注
followSchema.index({ follower: 1, following: 1 }, { unique: true });

// 查询粉丝列表
followSchema.index({ following: 1, createdAt: -1 });

// 查询关注列表
followSchema.index({ follower: 1, createdAt: -1 });

// ============ 静态方法 ============

/**
 * 查找某用户的粉丝列表
 * @param userId - 用户 ID
 * @param limit - 返回数量限制
 */
followSchema.statics.findFollowers = function (
  userId: string,
  limit: number = 20
) {
  return this.find({
    following: new Types.ObjectId(userId),
  } as any)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('follower', 'nickname avatar followerCount followingCount');
};

/**
 * 查找某用户的关注列表
 * @param userId - 用户 ID
 * @param limit - 返回数量限制
 */
followSchema.statics.findFollowing = function (
  userId: string,
  limit: number = 20
) {
  return this.find({
    follower: new Types.ObjectId(userId),
  } as any)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('following', 'nickname avatar followerCount followingCount');
};

/**
 * 检查是否已关注
 * @param followerId - 粉丝用户 ID
 * @param followingId - 被关注用户 ID
 */
followSchema.statics.isFollowing = async function (
  followerId: string,
  followingId: string
): Promise<boolean> {
  const count = await this.countDocuments({
    follower: new Types.ObjectId(followerId),
    following: new Types.ObjectId(followingId),
  } as any);
  return count > 0;
};

/**
 * 创建关注关系模型工厂函数
 * @param connection - 数据库连接
 * @returns Follow 模型
 */
export function createFollowModel(connection: Connection): IFollowModel {
  return connection.model<IFollowDocument, IFollowModel>(
    'Follow',
    followSchema,
    'follows'
  );
}

/**
 * 获取关注关系模型
 * @param connection - 数据库连接
 * @returns Follow 模型
 */
export function getFollowModel(connection: Connection): IFollowModel {
  if (connection.models.Follow) {
    return connection.models.Follow as IFollowModel;
  }
  return createFollowModel(connection);
}
