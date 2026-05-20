/**
 * 评论业务逻辑服务
 *
 * 提供评论的创建、查询、删除、点赞等功能
 * 支持一级评论和二级回复
 */

import { Connection, Types } from 'mongoose';
import { getCommentModel } from '../models/Comment';
import { getExploreRecordModel } from '../models/ExploreRecord';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import { NotificationService } from './notification.service';

/**
 * 评论服务类
 */
export class CommentService {
  private connection: Connection;
  private notificationService: NotificationService;

  constructor(connection: Connection) {
    this.connection = connection;
    this.notificationService = new NotificationService(connection);
  }

  /**
   * 发表评论（一级评论）
   * @param userId - 用户 ID
   * @param recordId - 笔记 ID
   * @param content - 评论内容
   */
  async createComment(
    userId: string,
    recordId: string,
    content: string
  ): Promise<any> {
    const CommentModel = getCommentModel(this.connection);
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    // 验证笔记是否存在
    const record = await ExploreRecordModel.findById(recordId);
    if (!record) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '笔记不存在' });
    }

    if (record.status !== 'published') {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '无法评论未发布的笔记' });
    }

    // 创建评论
    const comment = await CommentModel.create({
      record: recordId,
      user: userId,
      content,
      parentComment: null,
      replyTo: null,
    } as any);

    // 更新笔记的评论数
    await ExploreRecordModel.findByIdAndUpdate(recordId, {
      $inc: { commentCount: 1 },
    });

    // 创建通知（通知笔记作者）
    try {
      await this.notificationService.createNotification(
        record.user.toString(),
        userId,
        'comment_record',
        '评论了你的笔记',
        recordId,
        comment._id.toString()
      );
    } catch (error) {
      console.warn('Failed to create notification:', error);
    }

    return comment.populate('user', 'nickname avatarUrl');
  }

  /**
   * 回复评论（二级评论）
   * @param userId - 用户 ID
   * @param recordId - 笔记 ID
   * @param parentCommentId - 父评论 ID
   * @param replyToUserId - 回复的用户 ID
   * @param content - 评论内容
   */
  async replyComment(
    userId: string,
    recordId: string,
    parentCommentId: string,
    replyToUserId: string,
    content: string
  ): Promise<any> {
    const CommentModel = getCommentModel(this.connection);
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    // 验证笔记是否存在
    const record = await ExploreRecordModel.findById(recordId);
    if (!record) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '笔记不存在' });
    }

    // 验证父评论是否存在
    const parentComment = await CommentModel.findById(parentCommentId);
    if (!parentComment) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '父评论不存在' });
    }

    if (parentComment.status === 'deleted') {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '无法回复已删除的评论' });
    }

    // 验证父评论是否属于该笔记
    if (parentComment.record.toString() !== recordId) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '评论不属于该笔记' });
    }

    // 验证父评论是否为一级评论
    if (parentComment.parentComment) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '只能回复一级评论' });
    }

    // 创建回复
    const comment = await CommentModel.create({
      record: recordId,
      user: userId,
      content,
      parentComment: parentCommentId,
      replyTo: replyToUserId,
    } as any);

    // 更新笔记的评论数
    await ExploreRecordModel.findByIdAndUpdate(recordId, {
      $inc: { commentCount: 1 },
    });

    // 创建通知（通知被回复的用户）
    try {
      await this.notificationService.createNotification(
        replyToUserId,
        userId,
        'reply_comment',
        '回复了你的评论',
        recordId,
        comment._id.toString()
      );
    } catch (error) {
      console.warn('Failed to create notification:', error);
    }

    return comment.populate([
      { path: 'user', select: 'nickname avatarUrl' },
      { path: 'replyTo', select: 'nickname avatarUrl' },
    ]);
  }

  /**
   * 查询笔记的评论列表（一级评论）
   * @param recordId - 笔记 ID
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getRecordComments(
    recordId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ comments: any[]; total: number; page: number; limit: number }> {
    const CommentModel = getCommentModel(this.connection);

    const skip = (page - 1) * limit;

    const [comments, total] = await Promise.all([
      CommentModel.findByRecord(recordId, limit, skip),
      CommentModel.countDocuments({
        record: recordId,
        parentComment: null,
        status: 'published',
      } as any),
    ]);

    return {
      comments,
      total,
      page,
      limit,
    };
  }

  /**
   * 查询评论的回复列表（二级评论）
   * @param commentId - 评论 ID
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getCommentReplies(
    commentId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ replies: any[]; total: number; page: number; limit: number }> {
    const CommentModel = getCommentModel(this.connection);

    const skip = (page - 1) * limit;

    const [replies, total] = await Promise.all([
      CommentModel.findByParent(commentId, limit, skip),
      CommentModel.countDocuments({
        parentComment: commentId,
        status: 'published',
      } as any),
    ]);

    return {
      replies,
      total,
      page,
      limit,
    };
  }

  /**
   * 删除评论
   * @param userId - 用户 ID
   * @param commentId - 评论 ID
   */
  async deleteComment(userId: string, commentId: string): Promise<void> {
    const CommentModel = getCommentModel(this.connection);
    const ExploreRecordModel = getExploreRecordModel(this.connection);

    const comment = await CommentModel.findById(commentId);
    if (!comment) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '评论不存在' });
    }

    // 验证是否为评论作者
    if (comment.user.toString() !== userId) {
      throw new BusinessError({ code: ERROR_CODES.FORBIDDEN, message: '只能删除自己的评论' });
    }

    if (comment.status === 'deleted') {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '评论已删除' });
    }

    // 软删除评论
    comment.status = 'deleted';
    await comment.save();

    // 更新笔记的评论数
    await ExploreRecordModel.findByIdAndUpdate(comment.record, {
      $inc: { commentCount: -1 },
    });

    // 如果是一级评论，还需要删除所有回复
    if (!comment.parentComment) {
      const replies = await CommentModel.find({
        parentComment: commentId,
        status: 'published',
      } as any);

      if (replies.length > 0) {
        await CommentModel.updateMany(
          { parentComment: commentId } as any,
          { $set: { status: 'deleted' } }
        );

        // 更新笔记的评论数（减去回复数）
        await ExploreRecordModel.findByIdAndUpdate(comment.record, {
          $inc: { commentCount: -replies.length },
        });
      }
    }
  }

  /**
   * 点赞评论
   * @param userId - 用户 ID
   * @param commentId - 评论 ID
   */
  async likeComment(userId: string, commentId: string): Promise<void> {
    const CommentModel = getCommentModel(this.connection);

    const comment = await CommentModel.findById(commentId);
    if (!comment) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '评论不存在' });
    }

    if (comment.status === 'deleted') {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '无法点赞已删除的评论' });
    }

    // 检查是否已点赞（使用数组字段）
    const userObjectId = new Types.ObjectId(userId);
    if (comment.likedBy && comment.likedBy.some((id) => id.toString() === userObjectId.toString())) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '已经点赞过该评论' });
    }

    // 添加点赞
    await CommentModel.findByIdAndUpdate(commentId, {
      $inc: { likeCount: 1 },
      $push: { likedBy: userObjectId },
    });
  }

  /**
   * 取消点赞评论
   * @param userId - 用户 ID
   * @param commentId - 评论 ID
   */
  async unlikeComment(userId: string, commentId: string): Promise<void> {
    const CommentModel = getCommentModel(this.connection);

    const comment = await CommentModel.findById(commentId);
    if (!comment) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '评论不存在' });
    }

    // 检查是否已点赞
    const userObjectId = new Types.ObjectId(userId);
    if (!comment.likedBy || !comment.likedBy.some((id) => id.toString() === userObjectId.toString())) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '尚未点赞该评论' });
    }

    // 取消点赞
    await CommentModel.findByIdAndUpdate(commentId, {
      $inc: { likeCount: -1 },
      $pull: { likedBy: userObjectId },
    });
  }
}
