/**
 * 评论数据模型
 *
 * 定义评论的 Mongoose Schema 和模型
 * 支持一级评论和二级回复，通过 parentComment 字段区分层级
 */

import { Schema, Document, Model, Connection, Types } from 'mongoose';

/**
 * 评论文档接口
 */
export interface ICommentDocument extends Document {
  // 关联字段
  record: Schema.Types.ObjectId; // 关联的探店笔记 ID
  user: Schema.Types.ObjectId; // 评论用户 ID

  // 评论内容
  content: string; // 评论内容（1-500 字符）

  // 层级关系
  parentComment?: Schema.Types.ObjectId; // 父评论 ID（null 表示一级评论）
  replyTo?: Schema.Types.ObjectId; // 回复的用户 ID（用于 @ 显示）

  // 统计
  likeCount: number; // 点赞数
  likedBy: Schema.Types.ObjectId[]; // 点赞用户列表

  // 状态
  status: 'published' | 'deleted'; // 状态

  // 时间戳
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 评论模型接口
 */
export interface ICommentModel extends Model<ICommentDocument> {
  findByRecord(recordId: string, limit?: number, skip?: number): Promise<ICommentDocument[]>;
  findByParent(parentId: string, limit?: number, skip?: number): Promise<ICommentDocument[]>;
}

/**
 * 评论 Schema
 */
const commentSchema = new Schema<ICommentDocument>(
  {
    // 关联的探店笔记
    record: {
      type: Schema.Types.ObjectId,
      ref: 'ExploreRecord',
      required: true,
      index: true,
    },

    // 评论用户
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    // 评论内容
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 500,
    },

    // 父评论 ID（null 表示一级评论）
    parentComment: {
      type: Schema.Types.ObjectId,
      ref: 'Comment',
      default: null,
    },

    // 回复的用户 ID
    replyTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // 点赞数
    likeCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 点赞用户列表
    likedBy: {
      type: [Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },

    // 状态
    status: {
      type: String,
      enum: ['published', 'deleted'],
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

// 笔记 + 创建时间复合索引（查询笔记的评论列表）
commentSchema.index({ record: 1, createdAt: -1 });

// 父评论 + 创建时间复合索引（查询评论的回复列表）
commentSchema.index({ parentComment: 1, createdAt: -1 });

// 用户 + 创建时间复合索引（查询用户的评论历史）
commentSchema.index({ user: 1, createdAt: -1 });

// 状态索引
commentSchema.index({ status: 1 });

// ============ 静态方法 ============

/**
 * 查找某笔记的评论
 * @param recordId - 笔记 ID
 * @param limit - 返回数量限制
 * @param skip - 跳过数量
 */
commentSchema.statics.findByRecord = function (
  recordId: string,
  limit: number = 20,
  skip: number = 0
) {
  return this.find({
    record: new Types.ObjectId(recordId),
    parentComment: null, // 只查询一级评论
    status: 'published',
  } as any)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('user', 'nickname avatarUrl');
};

/**
 * 查找某评论的回复
 * @param parentId - 父评论 ID
 * @param limit - 返回数量限制
 * @param skip - 跳过数量
 */
commentSchema.statics.findByParent = function (
  parentId: string,
  limit: number = 20,
  skip: number = 0
) {
  return this.find({
    parentComment: new Types.ObjectId(parentId),
    status: 'published',
  } as any)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('user', 'nickname avatarUrl')
    .populate('replyTo', 'nickname');
};

/**
 * 创建评论模型工厂函数
 * @param connection - 数据库连接
 * @returns Comment 模型
 */
export function createCommentModel(connection: Connection): ICommentModel {
  return connection.model<ICommentDocument, ICommentModel>(
    'Comment',
    commentSchema,
    'comments'
  );
}

/**
 * 获取评论模型
 * @param connection - 数据库连接
 * @returns Comment 模型
 */
export function getCommentModel(connection: Connection): ICommentModel {
  if (connection.models.Comment) {
    return connection.models.Comment as ICommentModel;
  }
  return createCommentModel(connection);
}
