/**
 * 通知数据模型
 *
 * 定义用户通知的 Mongoose Schema 和模型
 * 支持点赞、评论、关注等互动通知
 */

import { Schema, Document, Model, Connection, Types } from 'mongoose';

/**
 * 通知类型枚举
 */
export type NotificationType = 'like_record' | 'comment_record' | 'reply_comment' | 'follow' | 'system';

/**
 * 通知文档接口
 */
export interface INotificationDocument extends Document {
  recipient: Schema.Types.ObjectId; // 接收者用户 ID
  sender: Schema.Types.ObjectId; // 发送者用户 ID
  type: NotificationType; // 通知类型
  relatedRecord?: Schema.Types.ObjectId; // 相关笔记 ID
  relatedComment?: Schema.Types.ObjectId; // 相关评论 ID
  content: string; // 通知内容
  isRead: boolean; // 是否已读
  createdAt: Date; // 创建时间
}

/**
 * 通知模型接口
 */
export interface INotificationModel extends Model<INotificationDocument> {
  findByRecipient(userId: string, isRead?: boolean, limit?: number): Promise<INotificationDocument[]>;
  countUnread(userId: string): Promise<number>;
  markAsRead(notificationId: string): Promise<void>;
  markAllAsRead(userId: string): Promise<void>;
}

/**
 * 通知 Schema
 */
const notificationSchema = new Schema<INotificationDocument>(
  {
    // 接收者用户 ID
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    // 发送者用户 ID
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // 通知类型
    type: {
      type: String,
      enum: ['like_record', 'comment_record', 'reply_comment', 'follow', 'system'],
      required: true,
    },

    // 相关笔记 ID
    relatedRecord: {
      type: Schema.Types.ObjectId,
      ref: 'ExploreRecord',
      default: null,
    },

    // 相关评论 ID
    relatedComment: {
      type: Schema.Types.ObjectId,
      ref: 'Comment',
      default: null,
    },

    // 通知内容
    content: {
      type: String,
      required: true,
      maxlength: 200,
    },

    // 是否已读
    isRead: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

// ============ 索引 ============

// 接收者 + 已读状态 + 创建时间复合索引（查询未读通知）
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

// 接收者 + 创建时间复合索引（查询所有通知）
notificationSchema.index({ recipient: 1, createdAt: -1 });

// TTL 索引，30 天后自动删除
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

// ============ 静态方法 ============

/**
 * 查找某用户的通知列表
 * @param userId - 用户 ID
 * @param isRead - 是否已读（可选）
 * @param limit - 返回数量限制
 */
notificationSchema.statics.findByRecipient = function (
  userId: string,
  isRead?: boolean,
  limit: number = 20
) {
  const query: any = {
    recipient: new Types.ObjectId(userId),
  };

  if (isRead !== undefined) {
    query.isRead = isRead;
  }

  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('sender', 'nickname avatar');
};

/**
 * 统计未读通知数量
 * @param userId - 用户 ID
 */
notificationSchema.statics.countUnread = function (userId: string): Promise<number> {
  return this.countDocuments({
    recipient: new Types.ObjectId(userId),
    isRead: false,
  } as any);
};

/**
 * 标记通知为已读
 * @param notificationId - 通知 ID
 */
notificationSchema.statics.markAsRead = async function (notificationId: string): Promise<void> {
  await this.updateOne(
    { _id: new Types.ObjectId(notificationId) },
    { $set: { isRead: true } }
  );
};

/**
 * 标记所有通知为已读
 * @param userId - 用户 ID
 */
notificationSchema.statics.markAllAsRead = async function (userId: string): Promise<void> {
  await this.updateMany(
    { recipient: new Types.ObjectId(userId), isRead: false } as any,
    { $set: { isRead: true } }
  );
};

/**
 * 创建通知模型工厂函数
 * @param connection - 数据库连接
 * @returns Notification 模型
 */
export function createNotificationModel(connection: Connection): INotificationModel {
  return connection.model<INotificationDocument, INotificationModel>(
    'Notification',
    notificationSchema,
    'notifications'
  );
}

/**
 * 获取通知模型
 * @param connection - 数据库连接
 * @returns Notification 模型
 */
export function getNotificationModel(connection: Connection): INotificationModel {
  if (connection.models.Notification) {
    return connection.models.Notification as INotificationModel;
  }
  return createNotificationModel(connection);
}
