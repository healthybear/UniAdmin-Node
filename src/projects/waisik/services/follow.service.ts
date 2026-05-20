/**
 * 关注业务逻辑服务
 *
 * 提供用户关注、取消关注、查询粉丝列表、查询关注列表等功能
 */

import { Connection, Types } from 'mongoose';
import { getFollowModel } from '../models/Follow';
import { getUserModel } from '../../../shared/models/User';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import { NotificationService } from './notification.service';

/**
 * 关注服务类
 */
export class FollowService {
  private connection: Connection;
  private notificationService: NotificationService;

  constructor(connection: Connection) {
    this.connection = connection;
    this.notificationService = new NotificationService(connection);
  }

  /**
   * 关注用户
   * @param followerId - 粉丝用户 ID（谁关注）
   * @param followingId - 被关注用户 ID（被谁关注）
   */
  async followUser(followerId: string, followingId: string): Promise<void> {
    const FollowModel = getFollowModel(this.connection);
    const UserModel = getUserModel(this.connection);

    // 不能关注自己
    if (followerId === followingId) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '不能关注自己' });
    }

    // 验证被关注用户是否存在
    const targetUser = await UserModel.findById(followingId);
    if (!targetUser) {
      throw new BusinessError({ code: ERROR_CODES.RESOURCE_NOT_FOUND, message: '用户不存在' });
    }

    // 检查是否已关注
    const existing = await FollowModel.isFollowing(followerId, followingId);
    if (existing) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '已经关注该用户' });
    }

    // 检查关注数量限制（最多 1000 人）
    const followingCount = await FollowModel.countDocuments({
      follower: new Types.ObjectId(followerId),
    } as any);

    if (followingCount >= 1000) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '关注数量已达上限（1000 人）' });
    }

    // 创建关注关系
    await FollowModel.create({
      follower: new Types.ObjectId(followerId),
      following: new Types.ObjectId(followingId),
    } as any);

    // 更新用户计数字段
    await Promise.all([
      UserModel.findByIdAndUpdate(followerId, { $inc: { followingCount: 1 } }),
      UserModel.findByIdAndUpdate(followingId, { $inc: { followerCount: 1 } }),
    ]);

    // 创建通知（通知被关注的用户）
    try {
      await this.notificationService.createNotification(
        followingId,
        followerId,
        'follow',
        '关注了你'
      );
    } catch (error) {
      console.warn('Failed to create notification:', error);
    }
  }

  /**
   * 取消关注用户
   * @param followerId - 粉丝用户 ID
   * @param followingId - 被关注用户 ID
   */
  async unfollowUser(followerId: string, followingId: string): Promise<void> {
    const FollowModel = getFollowModel(this.connection);
    const UserModel = getUserModel(this.connection);

    // 检查是否已关注
    const existing = await FollowModel.isFollowing(followerId, followingId);
    if (!existing) {
      throw new BusinessError({ code: ERROR_CODES.INVALID_REQUEST, message: '尚未关注该用户' });
    }

    // 删除关注关系
    await FollowModel.deleteOne({
      follower: new Types.ObjectId(followerId),
      following: new Types.ObjectId(followingId),
    } as any);

    // 更新用户计数字段
    await Promise.all([
      UserModel.findByIdAndUpdate(followerId, { $inc: { followingCount: -1 } }),
      UserModel.findByIdAndUpdate(followingId, { $inc: { followerCount: -1 } }),
    ]);
  }

  /**
   * 查询粉丝列表
   * @param userId - 用户 ID
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getFollowers(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ followers: any[]; total: number; page: number; limit: number }> {
    const FollowModel = getFollowModel(this.connection);

    const skip = (page - 1) * limit;

    const [followers, total] = await Promise.all([
      FollowModel.find({
        following: new Types.ObjectId(userId),
      } as any)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('follower', 'nickname avatarUrl followerCount followingCount'),
      FollowModel.countDocuments({
        following: new Types.ObjectId(userId),
      } as any),
    ]);

    return {
      followers: followers.map((f) => f.follower),
      total,
      page,
      limit,
    };
  }

  /**
   * 查询关注列表
   * @param userId - 用户 ID
   * @param page - 页码
   * @param limit - 每页数量
   */
  async getFollowing(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ following: any[]; total: number; page: number; limit: number }> {
    const FollowModel = getFollowModel(this.connection);

    const skip = (page - 1) * limit;

    const [following, total] = await Promise.all([
      FollowModel.find({
        follower: new Types.ObjectId(userId),
      } as any)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('following', 'nickname avatarUrl followerCount followingCount'),
      FollowModel.countDocuments({
        follower: new Types.ObjectId(userId),
      } as any),
    ]);

    return {
      following: following.map((f) => f.following),
      total,
      page,
      limit,
    };
  }

  /**
   * 批量查询关注状态
   * @param followerId - 粉丝用户 ID
   * @param userIds - 用户 ID 列表
   */
  async batchCheckFollowStatus(
    followerId: string,
    userIds: string[]
  ): Promise<{ [userId: string]: boolean }> {
    const FollowModel = getFollowModel(this.connection);

    const follows = await FollowModel.find({
      follower: new Types.ObjectId(followerId),
      following: { $in: userIds.map((id) => new Types.ObjectId(id)) },
    } as any).select('following');

    const result: { [userId: string]: boolean } = {};
    userIds.forEach((id) => {
      result[id] = false;
    });

    follows.forEach((follow) => {
      result[follow.following.toString()] = true;
    });

    return result;
  }
}
