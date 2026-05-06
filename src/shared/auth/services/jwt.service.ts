/**
 * JWT 令牌服务
 *
 * 提供 JWT 访问令牌和刷新令牌的生成、验证、存储和管理功能
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import config from '../../../config';
import { redisManager } from '../../redis';
import { logger } from '../../utils/logger';
import {
  AccessTokenPayload,
  RefreshTokenData,
  TokenPair,
  DeviceInfo,
} from '../types/token.types';

/**
 * JWT 服务类
 *
 * 负责管理访问令牌（Access Token）和刷新令牌（Refresh Token）的完整生命周期
 * - Access Token: 使用 JWT 格式，包含用户身份和权限信息，有效期较短
 * - Refresh Token: 使用 UUID 格式，存储在 Redis 中，有效期较长（7天）
 */
class JWTService {
  /** Access Token 密钥 */
  private readonly accessTokenSecret: string;
  /** Access Token 过期时间配置（如 "15m"） */
  private readonly accessTokenExpiresIn: string;
  /** Refresh Token 过期时间（秒），默认 7 天 */
  private readonly refreshTokenTTL: number = 7 * 24 * 60 * 60; // 7 days in seconds

  constructor() {
    this.accessTokenSecret = config.jwt.secret;
    this.accessTokenExpiresIn = config.jwt.accessTokenExpiresIn;
  }

  /**
   * 生成 Access Token
   *
   * @param payload - Token 载荷，包含用户 ID、角色等信息
   * @returns JWT 格式的 Access Token 字符串
   */
  generateAccessToken(payload: AccessTokenPayload): string {
    return jwt.sign(payload, this.accessTokenSecret, {
      expiresIn: this.accessTokenExpiresIn,
    } as jwt.SignOptions);
  }

  /**
   * 生成 Refresh Token（UUID）
   *
   * @returns UUID 格式的 Refresh Token 字符串
   */
  generateRefreshToken(): string {
    return randomUUID();
  }

  /**
   * 生成 Token 对
   * 同时生成 Access Token 和 Refresh Token，并将 Refresh Token 存储到 Redis
   *
   * @param userId - 用户 ID
   * @param globalRole - 全局角色
   * @param projectRoles - 项目角色映射
   * @param deviceInfo - 设备信息
   * @param projectName - 项目名称（可选）
   * @returns Token 对，包含 accessToken、refreshToken 和过期时间
   */
  async generateTokenPair(
    userId: string,
    globalRole: string,
    projectRoles: Record<string, string>,
    deviceInfo: DeviceInfo,
    projectName?: string
  ): Promise<TokenPair> {
    const accessTokenPayload: AccessTokenPayload = {
      userId,
      globalRole,
      projectRoles,
      deviceId: deviceInfo.deviceId,
    };

    const accessToken = this.generateAccessToken(accessTokenPayload);
    const refreshToken = this.generateRefreshToken();

    // 存储 Refresh Token 到 Redis
    await this.storeRefreshToken(userId, deviceInfo.deviceId, refreshToken, deviceInfo, projectName);

    // 解析 expiresIn（如 "15m" -> 900 秒）
    const expiresIn = this.parseExpiresIn(this.accessTokenExpiresIn);

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  /**
   * 验证 Access Token
   * 解析并验证 JWT 格式的 Access Token
   *
   * @param token - JWT 格式的 Access Token
   * @returns 解析后的 Token 载荷，验证失败返回 null
   */
  verifyAccessToken(token: string): AccessTokenPayload | null {
    try {
      const decoded = jwt.verify(token, this.accessTokenSecret) as AccessTokenPayload;
      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        logger.debug('Access token expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        logger.debug('Invalid access token');
      }
      return null;
    }
  }

  /**
   * 验证 Refresh Token
   * 从 Redis 中查询并验证 Refresh Token 的有效性
   *
   * @param refreshToken - Refresh Token 字符串
   * @param userId - 用户 ID
   * @param deviceId - 设备 ID
   * @returns Refresh Token 数据，验证失败返回 null
   */
  async verifyRefreshToken(
    refreshToken: string,
    userId: string,
    deviceId: string
  ): Promise<RefreshTokenData | null> {
    try {
      const redis = redisManager.getClient();
      const key = this.getRefreshTokenKey(userId, deviceId);
      const data = await redis.get(key);

      if (!data) {
        return null;
      }

      const tokenData: RefreshTokenData = JSON.parse(data);

      if (tokenData.token !== refreshToken) {
        return null;
      }

      return tokenData;
    } catch (error) {
      logger.error('Error verifying refresh token:', error);
      return null;
    }
  }

  /**
   * 存储 Refresh Token 到 Redis
   * 将 Refresh Token 及其关联的设备信息存储到 Redis，设置过期时间
   *
   * @param userId - 用户 ID
   * @param deviceId - 设备 ID
   * @param token - Refresh Token 字符串
   * @param deviceInfo - 设备详细信息
   * @param projectName - 项目名称（可选）
   * @throws {Error} Redis 存储失败时抛出异常
   */
  async storeRefreshToken(
    userId: string,
    deviceId: string,
    token: string,
    deviceInfo: DeviceInfo,
    projectName?: string
  ): Promise<void> {
    try {
      const redis = redisManager.getClient();
      const key = this.getRefreshTokenKey(userId, deviceId);
      const now = Date.now();

      const tokenData: RefreshTokenData = {
        token,
        userId,
        projectName: projectName || '',
        deviceInfo,
        createdAt: now,
        lastUsedAt: now,
      };

      await redis.setex(key, this.refreshTokenTTL, JSON.stringify(tokenData));
    } catch (error) {
      logger.error('Error storing refresh token:', error);
      throw error;
    }
  }

  /**
   * 获取 Refresh Token 数据
   */
  async getRefreshToken(userId: string, deviceId: string): Promise<RefreshTokenData | null> {
    try {
      const redis = redisManager.getClient();
      const key = this.getRefreshTokenKey(userId, deviceId);
      const data = await redis.get(key);

      if (!data) {
        return null;
      }

      return JSON.parse(data);
    } catch (error) {
      logger.error('Error getting refresh token:', error);
      return null;
    }
  }

  /**
   * 撤销 Refresh Token
   * 从 Redis 中删除指定的 Refresh Token
   *
   * @param userId - 用户 ID
   * @param deviceId - 设备 ID
   * @throws {Error} Redis 删除失败时抛出异常
   */
  async revokeRefreshToken(userId: string, deviceId: string): Promise<void> {
    try {
      const redis = redisManager.getClient();
      const key = this.getRefreshTokenKey(userId, deviceId);
      await redis.del(key);
    } catch (error) {
      logger.error('Error revoking refresh token:', error);
      throw error;
    }
  }

  /**
   * 撤销用户所有 Refresh Token
   * 删除用户在所有设备上的 Refresh Token，用于强制登出所有设备
   *
   * @param userId - 用户 ID
   * @throws {Error} Redis 删除失败时抛出异常
   */
  async revokeAllRefreshTokens(userId: string): Promise<void> {
    try {
      const redis = redisManager.getClient();
      const pattern = this.getRefreshTokenKey(userId, '*');
      const keysToDelete: string[] = [];

      // 使用 scan 代替 keys
      let cursor = '0';
      do {
        const result = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = result[0];
        const keys = result[1];
        keysToDelete.push(...keys);
      } while (cursor !== '0');

      if (keysToDelete.length > 0) {
        await redis.del(...keysToDelete);
      }
    } catch (error) {
      logger.error('Error revoking all refresh tokens:', error);
      throw error;
    }
  }

  /**
   * 获取用户所有登录设备
   * 查询用户在所有设备上的 Refresh Token 信息
   *
   * @param userId - 用户 ID
   * @returns Refresh Token 数据数组，包含设备信息
   */
  async getUserDevices(userId: string): Promise<RefreshTokenData[]> {
    try {
      const redis = redisManager.getClient();
      const pattern = this.getRefreshTokenKey(userId, '*');
      const devices: RefreshTokenData[] = [];

      // 使用 scan 代替 keys
      let cursor = '0';
      do {
        const result = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = result[0];
        const keys = result[1];

        for (const key of keys) {
          const data = await redis.get(key);
          if (data) {
            devices.push(JSON.parse(data));
          }
        }
      } while (cursor !== '0');

      return devices;
    } catch (error) {
      logger.error('Error getting user devices:', error);
      return [];
    }
  }

  /**
   * 获取用户设备数量
   * 统计用户当前登录的设备总数
   *
   * @param userId - 用户 ID
   * @returns 设备数量
   */
  async getUserDeviceCount(userId: string): Promise<number> {
    try {
      const redis = redisManager.getClient();
      const pattern = this.getRefreshTokenKey(userId, '*');
      let count = 0;

      // 使用 scan 代替 keys
      let cursor = '0';
      do {
        const result = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = result[0];
        const keys = result[1];
        count += keys.length;
      } while (cursor !== '0');

      return count;
    } catch (error) {
      logger.error('Error getting user device count:', error);
      return 0;
    }
  }

  /**
   * 检查设备是否存在
   * 验证指定用户的设备是否有有效的 Refresh Token
   *
   * @param userId - 用户 ID
   * @param deviceId - 设备 ID
   * @returns 设备是否存在
   */
  async deviceExists(userId: string, deviceId: string): Promise<boolean> {
    try {
      const redis = redisManager.getClient();
      const key = this.getRefreshTokenKey(userId, deviceId);
      const exists = await redis.exists(key);
      return exists === 1;
    } catch (error) {
      logger.error('Error checking device existence:', error);
      return false;
    }
  }

  /**
   * 更新 Refresh Token 最后使用时间
   * 更新 Token 的 lastUsedAt 字段，用于跟踪设备活跃状态
   *
   * @param userId - 用户 ID
   * @param deviceId - 设备 ID
   */
  async updateRefreshTokenLastUsed(userId: string, deviceId: string): Promise<void> {
    try {
      const tokenData = await this.getRefreshToken(userId, deviceId);
      if (tokenData) {
        tokenData.lastUsedAt = Date.now();
        const redis = redisManager.getClient();
        const key = this.getRefreshTokenKey(userId, deviceId);
        await redis.setex(key, this.refreshTokenTTL, JSON.stringify(tokenData));
      }
    } catch (error) {
      logger.error('Error updating refresh token last used:', error);
    }
  }

  /**
   * 通过 Refresh Token 查找用户信息
   * 遍历所有 Refresh Token，找到匹配的 Token 并返回其关联的用户信息
   * 注意：此方法会扫描所有 Token，性能开销较大，仅在必要时使用
   *
   * @param refreshToken - Refresh Token 字符串
   * @returns Refresh Token 数据，未找到返回 null
   */
  async findRefreshTokenData(refreshToken: string): Promise<RefreshTokenData | null> {
    try {
      const redis = redisManager.getClient();
      const pattern = 'refresh:*';

      // 使用 scan 代替 keys，避免阻塞
      let cursor = '0';
      do {
        const result = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = result[0];
        const keys = result[1];

        for (const key of keys) {
          const data = await redis.get(key);
          if (data) {
            const tokenData: RefreshTokenData = JSON.parse(data);
            if (tokenData.token === refreshToken) {
              return tokenData;
            }
          }
        }
      } while (cursor !== '0');

      return null;
    } catch (error) {
      logger.error('Error finding refresh token:', error);
      return null;
    }
  }

  /**
   * 生成 Refresh Token Redis Key
   * 构造 Redis 中存储 Refresh Token 的键名
   *
   * @param userId - 用户 ID
   * @param deviceId - 设备 ID
   * @returns Redis 键名，格式为 "refresh:userId:deviceId"
   */
  private getRefreshTokenKey(userId: string, deviceId: string): string {
    return `refresh:${userId}:${deviceId}`;
  }

  /**
   * 解析过期时间字符串
   * 将配置中的过期时间字符串（如 "15m", "7d"）转换为秒数
   *
   * @param expiresIn - 过期时间字符串，格式：数字+单位（s/m/h/d）
   * @returns 过期时间（秒），解析失败返回默认值 900 秒（15 分钟）
   */
  private parseExpiresIn(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) {
      return 900; // 默认 15 分钟
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 60 * 60;
      case 'd':
        return value * 24 * 60 * 60;
      default:
        return 900;
    }
  }
}

export const jwtService = new JWTService();
export default jwtService;
