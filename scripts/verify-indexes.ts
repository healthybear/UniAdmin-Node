/**
 * 验证数据库索引创建脚本
 *
 * 检查所有模型的索引是否成功创建
 */

import { connectToDatabase } from '../src/shared/database/connection';
import { getCommentModel } from '../src/projects/waisik/models/Comment';
import { getFollowModel } from '../src/projects/waisik/models/Follow';
import { getNotificationModel } from '../src/projects/waisik/models/Notification';
import { getReportModel } from '../src/projects/waisik/models/Report';
import { getUserStatsModel } from '../src/projects/waisik/models/UserStats';
import { getPlatformStatsModel } from '../src/projects/waisik/models/PlatformStats';
import { getShopStatsModel } from '../src/projects/waisik/models/ShopStats';

/**
 * 验证模型索引
 */
async function verifyIndexes() {
  console.log('开始验证索引...\n');

  try {
    // 连接数据库
    const connection = await connectToDatabase('waisik');
    console.log('✓ 数据库连接成功\n');

    // 获取所有模型
    const Comment = getCommentModel(connection);
    const Follow = getFollowModel(connection);
    const Notification = getNotificationModel(connection);
    const Report = getReportModel(connection);
    const UserStats = getUserStatsModel(connection);
    const PlatformStats = getPlatformStatsModel(connection);
    const ShopStats = getShopStatsModel(connection);

    // 验证 Comment 模型索引
    console.log('【Comment 模型】');
    const commentIndexes = await Comment.collection.getIndexes();
    console.log('索引列表:', Object.keys(commentIndexes));
    console.log('  - record_1_createdAt_-1:', commentIndexes['record_1_createdAt_-1'] ? '✓' : '✗');
    console.log('  - parentComment_1_createdAt_-1:', commentIndexes['parentComment_1_createdAt_-1'] ? '✓' : '✗');
    console.log('  - user_1_createdAt_-1:', commentIndexes['user_1_createdAt_-1'] ? '✓' : '✗');
    console.log('  - status_1:', commentIndexes['status_1'] ? '✓' : '✗');
    console.log();

    // 验证 Follow 模型索引
    console.log('【Follow 模型】');
    const followIndexes = await Follow.collection.getIndexes();
    console.log('索引列表:', Object.keys(followIndexes));
    console.log('  - follower_1_following_1 (unique):', followIndexes['follower_1_following_1'] ? '✓' : '✗');
    console.log('  - following_1_createdAt_-1:', followIndexes['following_1_createdAt_-1'] ? '✓' : '✗');
    console.log('  - follower_1_createdAt_-1:', followIndexes['follower_1_createdAt_-1'] ? '✓' : '✗');
    console.log();

    // 验证 Notification 模型索引
    console.log('【Notification 模型】');
    const notificationIndexes = await Notification.collection.getIndexes();
    console.log('索引列表:', Object.keys(notificationIndexes));
    console.log('  - recipient_1_isRead_1_createdAt_-1:', notificationIndexes['recipient_1_isRead_1_createdAt_-1'] ? '✓' : '✗');
    console.log('  - recipient_1_createdAt_-1:', notificationIndexes['recipient_1_createdAt_-1'] ? '✓' : '✗');
    console.log('  - createdAt_1 (TTL):', notificationIndexes['createdAt_1'] ? '✓' : '✗');
    console.log();

    // 验证 Report 模型索引
    console.log('【Report 模型】');
    const reportIndexes = await Report.collection.getIndexes();
    console.log('索引列表:', Object.keys(reportIndexes));
    console.log('  - status_1_createdAt_-1:', reportIndexes['status_1_createdAt_-1'] ? '✓' : '✗');
    console.log('  - reporter_1_createdAt_-1:', reportIndexes['reporter_1_createdAt_-1'] ? '✓' : '✗');
    console.log('  - targetType_1_targetId_1:', reportIndexes['targetType_1_targetId_1'] ? '✓' : '✗');
    console.log('  - handler_1_createdAt_-1:', reportIndexes['handler_1_createdAt_-1'] ? '✓' : '✗');
    console.log();

    // 验证 UserStats 模型索引
    console.log('【UserStats 模型】');
    const userStatsIndexes = await UserStats.collection.getIndexes();
    console.log('索引列表:', Object.keys(userStatsIndexes));
    console.log('  - user_1_date_-1 (unique):', userStatsIndexes['user_1_date_-1'] ? '✓' : '✗');
    console.log();

    // 验证 PlatformStats 模型索引
    console.log('【PlatformStats 模型】');
    const platformStatsIndexes = await PlatformStats.collection.getIndexes();
    console.log('索引列表:', Object.keys(platformStatsIndexes));
    console.log('  - date_-1 (unique):', platformStatsIndexes['date_-1'] ? '✓' : '✗');
    console.log();

    // 验证 ShopStats 模型索引
    console.log('【ShopStats 模型】');
    const shopStatsIndexes = await ShopStats.collection.getIndexes();
    console.log('索引列表:', Object.keys(shopStatsIndexes));
    console.log('  - shop_1_date_-1 (unique):', shopStatsIndexes['shop_1_date_-1'] ? '✓' : '✗');
    console.log();

    console.log('✓ 所有索引验证完成');
    process.exit(0);
  } catch (error) {
    console.error('✗ 索引验证失败:', error);
    process.exit(1);
  }
}

// 执行验证
verifyIndexes();
