/**
 * Redis 连接管理器
 *
 * 管理 Redis 客户端的连接、断开和健康检查
 * 提供单例模式的 Redis 客户端访问
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import Redis from 'ioredis';
import { logger } from '../utils/logger';
import config from '../../config';

class RedisManager {
  private client: Redis | null = null;
  private _isConnected: boolean = false;

  /**
   * 初始化 Redis 连接
   */
  async connect(): Promise<void> {
    if (this.client) {
      logger.warn('Redis client already exists');
      return;
    }

    try {
      this.client = new Redis({
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password || undefined,
        db: config.redis.db,
        keyPrefix: config.redis.keyPrefix,
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        retryStrategy: (times: number) => {
          if (times > 10) {
            logger.error('Redis retry limit exceeded');
            return null;
          }
          return Math.min(times * 50, 2000);
        },
        reconnectOnError: (err: Error) => {
          const targetError = 'READONLY';
          if (err.message.includes(targetError)) {
            return true;
          }
          return false;
        },
      });

      // 监听事件
      this.client.on('connect', () => {
        logger.info('Redis connecting...');
      });

      this.client.on('ready', () => {
        this._isConnected = true;
        logger.info('Redis connected successfully');
      });

      this.client.on('error', (err) => {
        logger.error('Redis error:', err);
      });

      this.client.on('close', () => {
        this._isConnected = false;
        logger.warn('Redis connection closed');
      });

      this.client.on('reconnecting', () => {
        logger.info('Redis reconnecting...');
      });

      // 等待连接就绪
      await this.client.ping();
    } catch (error) {
      logger.error('Failed to connect to Redis:', error);
      throw error;
    }
  }

  /**
   * 获取 Redis 客户端实例
   */
  getClient(): Redis {
    if (!this.client) {
      throw new Error('Redis client not initialized. Call connect() first.');
    }
    return this.client;
  }

  /**
   * 检查连接状态
   */
  isConnected(): boolean {
    return this._isConnected;
  }

  /**
   * 获取详细健康状态
   */
  async getHealthStatus(): Promise<{
    connected: boolean;
    latency?: number;
    error?: string;
  }> {
    if (!this.client || !this._isConnected) {
      return { connected: false, error: 'Not connected' };
    }

    try {
      const start = Date.now();
      await this.client.ping();
      const latency = Date.now() - start;

      return { connected: true, latency };
    } catch (error) {
      return {
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * 关闭连接
   */
  async disconnect(): Promise<void> {
    if (!this.client) {
      return;
    }

    try {
      await this.client.quit();
      this.client = null;
      this._isConnected = false;
      logger.info('Redis disconnected gracefully');
    } catch (error) {
      logger.error('Error disconnecting Redis:', error);
      // 强制关闭
      if (this.client) {
        this.client.disconnect();
      }
      this.client = null;
      this._isConnected = false;
    }
  }
}

export const redisManager = new RedisManager();
export default redisManager;
