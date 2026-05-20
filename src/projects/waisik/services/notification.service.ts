/**
 * 通知业务逻辑服务
 *
 * 提供通知的创建、查询、标记已读、删除等功能
 */

import { Connection, Types } from 'mongoose';
import { getNotificationModel, NotificationType } from '../models/Notification';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';

/**
 * 通知服务类
 */
export class NotificationService {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * 创建通知
   * @param recipientId - 接收者用户 ID
   * @param senderId - 发送者用户 ID
   * @param type - 通知类型
   * @param content - 通知内容
   * @param relatedRecordId - 相关笔记 ID（可选）
   * @param relatedCommentId - 相关评论 ID（可选）
   */
  async createNotification(
    recipientId: string,
    senderId: string,
    type: NotificationType,
    content: string,
    relatedRecordId?: string,
    relatedCommentId?: string
  ): Promise<void> {
    const NotificationModel = getNotificationModel(this.connection);

    // 不给自己发通知
    if (recipientId === senderId) {
      return;
    }

    // 检查是否存在重复通知（去重机制）
    const recentNotification = await NotificationModel.findOne({
      recipient: new Types.ObjectId(recipientId),
      sender: new Types.ObjectId(senderId),
      type,
      relatedRecord: relatedRecordId ? new Types.ObjectId(relatedRecordId) : null,
      relatedComment: relatedCommentId ? new Types.ObjectId(relatedCommentId) : null,
      createdAt: { $gte: new Date(Date.now() - 60000) }, // 1 分钟内
    } as any);

    if (recentNotification) {
      return; // 1 分钟内有相同通知，不重复创建
    }

    // 创建通知
    await NotificationModel.create({
      recipient: new Types.ObjectId(recipientId),
      sender: new Types.ObjectId(senderId),
      type,
      content,
      relatedRecord: relatedRecordId ? new Types.ObjectId(relatedRecordId) : null,
      relatedComment: relatedCommentId ? new Types.ObjectId(relatedCommentId) : null,
    } as any);
  }

  /**
   * 查询通知列表
   * @param userId - 用户 ID
   * @param isRead - 是否已读（可选）
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getNotifications(
    userId: string,
    isRead?: boolean,
    page: number = 1,
    limit: number = 20
  ): Promise<{ notifications: any[]; total: number; page: number; limit: number }> {
    const NotificationModel = getNotificationModel(this.connection);

    const skip = (page - 1) * limit;

    const query: any = {
      recipient: new Types.ObjectId(userId),
    };

    if (isRead !== undefined) {
      query.isRead = isRead;
    }

    const [notifications, total] = await Promise.all([
      NotificationModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender', 'nickname avatarUrl'),
      NotificationModel.countDocuments(query),
    ]);

    return {
      notifications,
      total,
      page,
      limit,
    };
  }

  /**
   * 查询未读通知数量
   * @param userId - 用户 ID
   */
  async getUnreadCount(userId: string): Promise<number> {
    const NotificationModel = getNotificationModel(this.connection);

    return NotificationModel.countUnread(userId);
  }

  /**
   * 标记单条通知为已读
   * @param userId - 用户 ID
   * @param notificationId - 通知 ID
   */
  async markAsRead(userId: string, notificationId: string): Promise<void> {
    const NotificationModel = getNotificationModel(this.connection);

    const notification = await NotificationModel.findById(notificationId);
    if (!notification) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '通知不存在' });
    }

    // 验证是否为通知接收者
    if (notification.recipient.toString() !== userId) {
      throw new BusinessError({ code: ERROR_CODES.FORBIDDEN, message: '无权操作该通知' });
    }

    await NotificationModel.markAsRead(notificationId);
  }

  /**
   * 标记全部通知为已读
   * @param userId - 用户 ID
   */
  async markAllAsRead(userId: string): Promise<void> {
    const NotificationModel = getNotificationModel(this.connection);

    await NotificationModel.markAllAsRead(userId);
  }

  /**
   * 删除通知
   * @param userId - 用户 ID
   * @param notificationId - 通知 ID
   */
  async deleteNotification(userId: string, notificationId: string): Promise<void> {
    const NotificationModel = getNotificationModel(this.connection);

    const notification = await NotificationModel.findById(notificationId);
    if (!notification) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '通知不存在' });
    }

    // 验证是否为通知接收者
    if (notification.recipient.toString() !== userId) {
      throw new BusinessError({ code: ERROR_CODES.FORBIDDEN, message: '无权操作该通知' });
    }

    await NotificationModel.findByIdAndDelete(notificationId);
  }

  /**
   * 生成通知内容
   * @param type - 通知类型
   * @param senderName - 发送者昵称
   * @param extraInfo - 额外信息（可选）
   */
  static generateNotificationContent(
    type: NotificationType,
    senderName: string,
    extraInfo?: string
  ): string {
    switch (type) {
      case 'like_record':
        return `${senderName} 赞了你的笔记`;
      case 'comment_record':
        return `${senderName} 评论了你的笔记${extraInfo ? `: ${extraInfo}` : ''}`;
      case 'reply_comment':
        return `${senderName} 回复了你的评论${extraInfo ? `: ${extraInfo}` : ''}`;
      case 'follow':
        return `${senderName} 关注了你`;
      case 'system':
        return extraInfo || '系统通知';
      default:
        return '新通知';
    }
  }
}
