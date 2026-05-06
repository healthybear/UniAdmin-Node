/**
 * 数据库连接管理器
 *
 * 管理多项目的 MongoDB 数据库连接
 * 支持连接池、健康检查和优雅关闭
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import mongoose, { Connection } from 'mongoose';
import logger from '../utils/logger';

interface DatabaseConfig {
  uri: string;
  options?: mongoose.ConnectOptions;
}

export class DatabaseManager {
  private connections: Map<string, Connection> = new Map();

  /**
   * 连接到指定项目的数据库
   */
  async connect(projectName: string, config: DatabaseConfig): Promise<Connection> {
    if (this.connections.has(projectName)) {
      logger.warn(`Database connection for project "${projectName}" already exists`);
      return this.connections.get(projectName)!;
    }

    try {
      const defaultOptions: mongoose.ConnectOptions = {
        maxPoolSize: 10,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        ...config.options,
      };

      const connection = await mongoose.createConnection(config.uri, defaultOptions).asPromise();

      // 监听连接事件
      connection.on('connected', () => {
        logger.info(`MongoDB connected for project: ${projectName}`);
      });

      connection.on('error', (err) => {
        logger.error(`MongoDB connection error for project: ${projectName}`, { error: err.message });
      });

      connection.on('disconnected', () => {
        logger.warn(`MongoDB disconnected for project: ${projectName}`);
      });

      this.connections.set(projectName, connection);
      logger.info(`Database connection established for project: ${projectName}`);

      return connection;
    } catch (error) {
      logger.error(`Failed to connect to database for project: ${projectName}`, { error });
      throw error;
    }
  }

  /**
   * 获取指定项目的数据库连接
   */
  getConnection(projectName: string): Connection | undefined {
    return this.connections.get(projectName);
  }

  /**
   * 检查所有数据库连接状态
   */
  async checkHealth(): Promise<Record<string, boolean>> {
    const health: Record<string, boolean> = {};

    for (const [projectName, connection] of this.connections.entries()) {
      try {
        // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
        health[projectName] = connection.readyState === 1;
      } catch (error) {
        health[projectName] = false;
      }
    }

    return health;
  }

  /**
   * 获取健康状态（别名方法）
   */
  async getHealthStatus(): Promise<Record<string, boolean>> {
    return this.checkHealth();
  }

  /**
   * 关闭指定项目的数据库连接
   */
  async disconnect(projectName: string): Promise<void> {
    const connection = this.connections.get(projectName);
    if (connection) {
      await connection.close();
      this.connections.delete(projectName);
      logger.info(`Database connection closed for project: ${projectName}`);
    }
  }

  /**
   * 关闭所有数据库连接
   */
  async disconnectAll(): Promise<void> {
    const promises = Array.from(this.connections.keys()).map((projectName) =>
      this.disconnect(projectName)
    );
    await Promise.all(promises);
    logger.info('All database connections closed');
  }
}

// 导出单例
export const databaseManager = new DatabaseManager();
