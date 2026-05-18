/**
 * 数据迁移脚本
 *
 * 为现有数据添加新字段，初始化统计数据
 */

import { connectToDatabase } from '../src/shared/database/connection';
import { getUserModel } from '../src/shared/models/User';
import { getExploreRecordModel } from '../src/projects/waisik/models/ExploreRecord';
import { getShopModel } from '../src/projects/waisik/models/Shop';
import { logger } from '../src/shared/utils/logger';

/**
 * 执行数据迁移
 */
async function migrate() {
  logger.info('开始执行数据迁移...');

  try {
    // 连接数据库
    const connection = await connectToDatabase('waisik');
    logger.info('数据库连接成功');

    const UserModel = getUserModel(connection);
    const ExploreRecordModel = getExploreRecordModel(connection);
    const ShopModel = getShopModel(connection);

    // 1. 为现有用户添加 followerCount、followingCount、recordCount 字段
    logger.info('步骤 1: 为现有用户添加统计字段...');
    const usersUpdateResult = await UserModel.updateMany(
      {
        $or: [
          { followerCount: { $exists: false } },
          { followingCount: { $exists: false } },
          { recordCount: { $exists: false } },
        ],
      },
      {
        $set: {
          followerCount: 0,
          followingCount: 0,
          recordCount: 0,
        },
      }
    );
    logger.info(`用户字段更新完成，影响 ${usersUpdateResult.modifiedCount} 条记录`);

    // 2. 统计现有用户的笔记数量，更新 recordCount
    logger.info('步骤 2: 统计用户笔记数量...');
    const users = await UserModel.find({ status: 'active' });
    let userCount = 0;

    for (const user of users) {
      const recordCount = await ExploreRecordModel.countDocuments({
        user: user._id,
        status: 'published',
      });

      if (recordCount > 0) {
        await UserModel.findByIdAndUpdate(user._id, {
          $set: { recordCount },
        });
        userCount++;
      }
    }
    logger.info(`用户笔记数量统计完成，更新 ${userCount}/${users.length} 个用户`);

    // 3. 为现有笔记添加 commentCount、viewCount 字段
    logger.info('步骤 3: 为现有笔记添加统计字段...');
    const recordsUpdateResult = await ExploreRecordModel.updateMany(
      {
        $or: [
          { commentCount: { $exists: false } },
          { viewCount: { $exists: false } },
        ],
      },
      {
        $set: {
          commentCount: 0,
          viewCount: 0,
        },
      }
    );
    logger.info(`笔记字段更新完成，影响 ${recordsUpdateResult.modifiedCount} 条记录`);

    // 4. 为现有店铺添加 viewCount 字段
    logger.info('步骤 4: 为现有店铺添加统计字段...');
    const shopsUpdateResult = await ShopModel.updateMany(
      {
        viewCount: { $exists: false },
      },
      {
        $set: {
          viewCount: 0,
        },
      }
    );
    logger.info(`店铺字段更新完成，影响 ${shopsUpdateResult.modifiedCount} 条记录`);

    logger.info('数据迁移完成！');
    process.exit(0);
  } catch (error) {
    logger.error('数据迁移失败:', error);
    process.exit(1);
  }
}

// 执行迁移
migrate();
