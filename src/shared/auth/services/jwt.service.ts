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

class JWTService {
  private readonly accessTokenSecret: string;
  private readonly accessTokenExpiresIn: string;
  private readonly refreshTokenTTL: number = 7 * 24 * 60 * 60; // 7 days in seconds

  constructor() {
    this.accessTokenSecret = config.jwt.secret;
    this.accessTokenExpiresIn = config.jwt.accessTokenExpiresIn;
  }

  /**
   * 生成 Access Token
   */
  generateAccessToken(payload: AccessTokenPayload): string {
    return jwt.sign(payload, this.accessTokenSecret, {
      expiresIn: this.accessTokenExpiresIn,
    } as jwt.SignOptions);
  }

  /**
   * 生成 Refresh Token（UUID）
   */
  generateRefreshToken(): string {
    return randomUUID();
  }

  /**
   * 生成 Token 对
   */
  async generateTokenPair(
    userId: string,
    globalRole: string,
    projectRoles: Record<string, string>,
    deviceInfo: DeviceInfo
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
    await this.storeRefreshToken(userId, deviceInfo.deviceId, refreshToken, deviceInfo);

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
   */
  async storeRefreshToken(
    userId: string,
    deviceId: string,
    token: string,
    deviceInfo: DeviceInfo
  ): Promise<void> {
    try {
      const redis = redisManager.getClient();
      const key = this.getRefreshTokenKey(userId, deviceId);
      const now = Date.now();

      const tokenData: RefreshTokenData = {
        token,
        userId,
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
   */
  async revokeAllRefreshTokens(userId: string): Promise<void> {
    try {
      const redis = redisManager.getClient();
      const pattern = this.getRefreshTokenKey(userId, '*');
      const keys = await redis.keys(pattern);

      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.error('Error revoking all refresh tokens:', error);
      throw error;
    }
  }

  /**
   * 获取用户所有登录设备
   */
  async getUserDevices(userId: string): Promise<RefreshTokenData[]> {
    try {
      const redis = redisManager.getClient();
      const pattern = this.getRefreshTokenKey(userId, '*');
      const keys = await redis.keys(pattern);

      if (keys.length === 0) {
        return [];
      }

      const devices: RefreshTokenData[] = [];
      for (const key of keys) {
        const data = await redis.get(key);
        if (data) {
          devices.push(JSON.parse(data));
        }
      }

      return devices;
    } catch (error) {
      logger.error('Error getting user devices:', error);
      return [];
    }
  }

  /**
   * 获取用户设备数量
   */
  async getUserDeviceCount(userId: string): Promise<number> {
    try {
      const redis = redisManager.getClient();
      const pattern = this.getRefreshTokenKey(userId, '*');
      const keys = await redis.keys(pattern);
      return keys.length;
    } catch (error) {
      logger.error('Error getting user device count:', error);
      return 0;
    }
  }

  /**
   * 检查设备是否存在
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
   * 生成 Refresh Token Redis Key
   */
  private getRefreshTokenKey(userId: string, deviceId: string): string {
    return `refresh:${userId}:${deviceId}`;
  }

  /**
   * 解析过期时间字符串（如 "15m" -> 900）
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
