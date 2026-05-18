/**
 * 点赞业务逻辑服务
 *
 * 提供对店铺和探店笔记的点赞和取消点赞功能
 */

import { Connection, Types } from 'mongoose';
import { getLikeModel, LikeTargetType } from '../models/Like';
import { getShopModel } from '../models/Shop';
import { getExploreRecordModel } from '../models/ExploreRecord';
import { BusinessError } from '../../../shared/errors/BusinessError';
import { ERROR_CODES } from '../../../shared/constants/errorCodes';
import { ShopService } from './shop.service';
import { ExploreRecordService } from './explore-record.service';
import { NotificationService } from './notification.service';

/**
 * 点赞服务类
 */
export class LikeService {
  private connection: Connection;
  private shopService: ShopService;
  private exploreRecordService: ExploreRecordService;
  private notificationService: NotificationService;

  constructor(connection: Connection) {
    this.connection = connection;
    this.shopService = new ShopService(connection);
    this.exploreRecordService = new ExploreRecordService(connection);
    this.notificationService = new NotificationService(connection);
  }

  /**
   * 点赞
   * @param userId - 用户 ID
   * @param targetType - 目标类型
   * @param targetId - 目标 ID
   */
  async createLike(
    userId: string,
    targetType: LikeTargetType,
    targetId: string
  ): Promise<void> {
    const LikeModel = getLikeModel(this.connection);

    // 验证目标是否存在
    await this.validateTarget(targetType, targetId);

    // 检查是否已点赞
    const existing = await LikeModel.findOne({
      user: new Types.ObjectId(userId),
      targetType,
      targetId: new Types.ObjectId(targetId)
    } as any);
    if (existing) {
      throw new BusinessError({
        code: ERROR_CODES.INVALID_REQUEST,
        message: '已点赞',
      });
    }

    // 创建点赞
    await LikeModel.create({
      user: new Types.ObjectId(userId),
      targetType,
      targetId: new Types.ObjectId(targetId)
    } as any);

    // 更新目标点赞数
    await this.updateTargetLikeCount(targetType, targetId, 1);

    // 创建通知（仅对探店笔记点赞时通知）
    if (targetType === 'explore_record') {
      try {
        const ExploreRecordModel = getExploreRecordModel(this.connection);
        const record = await ExploreRecordModel.findById(targetId);
        if (record) {
          await this.notificationService.createNotification(
            record.user.toString(),
            userId,
            'like_record',
            '赞了你的笔记',
            targetId
          );
        }
      } catch (error) {
        console.warn('Failed to create notification:', error);
      }
    }
  }

  /**
   * 取消点赞
   * @param userId - 用户 ID
   * @param targetType - 目标类型
   * @param targetId - 目标 ID
   */
  async deleteLike(
    userId: string,
    targetType: LikeTargetType,
    targetId: string
  ): Promise<void> {
    const LikeModel = getLikeModel(this.connection);

    const like = await LikeModel.findOne({
      user: new Types.ObjectId(userId),
      targetType,
      targetId: new Types.ObjectId(targetId)
    } as any);
    if (!like) {
      throw new BusinessError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: '未点赞',
      });
    }

    await like.deleteOne();

    // 更新目标点赞数
    await this.updateTargetLikeCount(targetType, targetId, -1);
  }

  /**
   * 检查是否已点赞
   * @param userId - 用户 ID
   * @param targetType - 目标类型
   * @param targetId - 目标 ID
   */
  async checkLike(
    userId: string,
    targetType: LikeTargetType,
    targetId: string
  ): Promise<boolean> {
    const LikeModel = getLikeModel(this.connection);
    return LikeModel.checkLike(userId, targetType, targetId);
  }

  /**
   * 验证目标是否存在
   * @param targetType - 目标类型
   * @param targetId - 目标 ID
   */
  private async validateTarget(targetType: LikeTargetType, targetId: string): Promise<void> {
    if (targetType === 'shop') {
      const ShopModel = getShopModel(this.connection);
      const shop = await ShopModel.findById(targetId);
      if (!shop) {
        throw new BusinessError({
          code: ERROR_CODES.RESOURCE_NOT_FOUND,
          message: '店铺不存在',
        });
      }
    } else if (targetType === 'explore_record') {
      const ExploreRecordModel = getExploreRecordModel(this.connection);
      const record = await ExploreRecordModel.findById(targetId);
      if (!record) {
        throw new BusinessError({
          code: ERROR_CODES.RESOURCE_NOT_FOUND,
          message: '探店笔记不存在',
        });
      }
    }
  }

  /**
   * 更新目标点赞数
   * @param targetType - 目标类型
   * @param targetId - 目标 ID
   * @param increment - 增量
   */
  private async updateTargetLikeCount(
    targetType: LikeTargetType,
    targetId: string,
    increment: number
  ): Promise<void> {
    if (targetType === 'shop') {
      await this.shopService.updateShopStats(targetId, 'likeCount', increment);
    } else if (targetType === 'explore_record') {
      await this.exploreRecordService.updateRecordLikeCount(targetId, increment);
    }
  }
}
