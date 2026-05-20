/**
 * 管理员控制器
 *
 * 提供管理员操作接口，如索引同步等
 */

import { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { getShopModel } from '../models/Shop';
import { getExploreRecordModel } from '../models/ExploreRecord';
import { getUserModel } from '../../../shared/models/User';

export class AdminController {
  private connection: Connection;

  constructor(connection: Connection) {
    this.connection = connection;
  }

  /**
   * 同步数据库索引
   */
  syncIndexes = async (_req: Request, res: Response): Promise<void> => {
    try {
      const ShopModel = getShopModel(this.connection);
      const ExploreRecordModel = getExploreRecordModel(this.connection);
      const UserModel = getUserModel(this.connection);

      const results = [];

      // 同步 Shop 索引
      try {
        await ShopModel.collection.dropIndexes();
        await ShopModel.syncIndexes();
        results.push({ model: 'Shop', status: 'success' });
      } catch (error) {
        results.push({
          model: 'Shop',
          status: 'error',
          message: error instanceof Error ? error.message : '未知错误'
        });
      }

      // 同步 ExploreRecord 索引
      try {
        await ExploreRecordModel.collection.dropIndexes();
        await ExploreRecordModel.syncIndexes();
        results.push({ model: 'ExploreRecord', status: 'success' });
      } catch (error) {
        results.push({
          model: 'ExploreRecord',
          status: 'error',
          message: error instanceof Error ? error.message : '未知错误'
        });
      }

      // 同步 User 索引
      try {
        await UserModel.collection.dropIndexes();
        await UserModel.syncIndexes();
        results.push({ model: 'User', status: 'success' });
      } catch (error) {
        results.push({
          model: 'User',
          status: 'error',
          message: error instanceof Error ? error.message : '未知错误'
        });
      }

      const hasError = results.some(r => r.status === 'error');

      res.json({
        code: hasError ? 1 : 0,
        message: hasError ? '部分索引同步失败' : '索引同步成功',
        data: { results },
      });
    } catch (error) {
      res.status(500).json({
        code: 1,
        message: '索引同步失败',
        error: error instanceof Error ? error.message : '未知错误',
      });
    }
  };
}
