/**
 * 统计数据计算定时任务
 *
 * 每天凌晨 3:00 执行统计数据计算
 * 包括个人统计、全局统计、店铺统计
 */

import cron from 'node-cron';
import { Connection } from 'mongoose';
import { StatsService } from '../../projects/waisik/services/stats.service';
import { getUserModel } from '../models/User';
import { getShopModel } from '../../projects/waisik/models/Shop';
import { AccountStatus } from '../types/auth.types';
import { logger } from '../utils/logger';

/**
 * 调度统计计算任务
 * @param connection - 数据库连接
 */
export function scheduleStatsCalculation(connection: Connection): void {
  // 每天凌晨 3:00 执行
  cron.schedule('0 3 * * *', async () => {
    logger.info('开始执行统计数据计算任务...');

    try {
      const statsService = new StatsService(connection);

      // 1. 计算全局统计
      logger.info('计算全局统计数据...');
      await statsService.calculatePlatformStats();
      logger.info('全局统计数据计算完成');

      // 2. 计算所有用户的统计数据
      logger.info('计算用户统计数据...');
      const UserModel = getUserModel(connection);
      const users = await UserModel.find({ status: AccountStatus.ACTIVE } as any).select('_id');

      let userCount = 0;
      for (const user of users) {
        try {
          await statsService.calculateUserStats(user._id.toString());
          userCount++;
        } catch (error) {
          logger.error(`计算用户 ${user._id} 统计数据失败:`, error);
        }
      }
      logger.info(`用户统计数据计算完成，共 ${userCount}/${users.length} 个用户`);

      // 3. 计算所有店铺的统计数据
      logger.info('计算店铺统计数据...');
      const ShopModel = getShopModel(connection);
      const shops = await ShopModel.find({ status: 'active' }).select('_id');

      let shopCount = 0;
      for (const shop of shops) {
        try {
          await statsService.calculateShopStats(shop._id.toString());
          shopCount++;
        } catch (error) {
          logger.error(`计算店铺 ${shop._id} 统计数据失败:`, error);
        }
      }
      logger.info(`店铺统计数据计算完成，共 ${shopCount}/${shops.length} 个店铺`);

      logger.info('统计数据计算任务执行完成');
    } catch (error) {
      logger.error('统计数据计算任务执行失败:', error);
    }
  });

  logger.info('统计数据计算定时任务已注册（每天凌晨 3:00 执行）');
}
