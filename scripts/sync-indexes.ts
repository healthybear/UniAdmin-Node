/**
 * 同步数据库索引脚本
 *
 * 为所有模型创建必要的索引，包括文本搜索索引
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import { getShopModel } from '../src/projects/waisik/models/Shop';
import { getExploreRecordModel } from '../src/projects/waisik/models/ExploreRecord';
import { getUserModel } from '../src/shared/models/User';

async function syncIndexes() {
  try {
    console.log('连接到数据库...');

    // 从环境变量获取 MongoDB URI
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
    console.log('MongoDB URI:', mongoUri.replace(/:[^:@]+@/, ':****@')); // 隐藏密码

    // 连接到 waisik 数据库
    const waisikConnection = await mongoose.createConnection(mongoUri, {
      dbName: 'waisik',
      authSource: 'admin', // 认证数据库
    }).asPromise();

    console.log('数据库连接成功');

    // 获取模型
    const ShopModel = getShopModel(waisikConnection);
    const ExploreRecordModel = getExploreRecordModel(waisikConnection);
    const UserModel = getUserModel(waisikConnection);

    console.log('\n开始同步索引...\n');

    // 同步 Shop 索引
    console.log('同步 Shop 模型索引...');
    await ShopModel.syncIndexes();
    console.log('✓ Shop 索引同步完成');

    // 同步 ExploreRecord 索引
    console.log('同步 ExploreRecord 模型索引...');
    await ExploreRecordModel.syncIndexes();
    console.log('✓ ExploreRecord 索引同步完成');

    // 同步 User 索引
    console.log('同步 User 模型索引...');
    await UserModel.syncIndexes();
    console.log('✓ User 索引同步完成');

    console.log('\n所有索引同步完成！');

    // 列出所有索引
    console.log('\n=== Shop 索引 ===');
    const shopIndexes = await ShopModel.collection.getIndexes();
    console.log(JSON.stringify(shopIndexes, null, 2));

    console.log('\n=== ExploreRecord 索引 ===');
    const recordIndexes = await ExploreRecordModel.collection.getIndexes();
    console.log(JSON.stringify(recordIndexes, null, 2));

    console.log('\n=== User 索引 ===');
    const userIndexes = await UserModel.collection.getIndexes();
    console.log(JSON.stringify(userIndexes, null, 2));

    await waisikConnection.close();
    console.log('\n数据库连接已关闭');

    process.exit(0);
  } catch (error) {
    console.error('同步索引失败:', error);
    process.exit(1);
  }
}

syncIndexes();
