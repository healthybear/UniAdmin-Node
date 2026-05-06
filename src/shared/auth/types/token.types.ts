/**
 * Token 相关类型定义
 *
 * 定义 JWT Token 和设备信息的数据结构
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

/**
 * 设备信息接口
 * 记录用户登录设备的详细信息
 */
export interface DeviceInfo {
  platform: 'ios' | 'android' | 'web' | 'miniprogram';
  deviceId: string;
  deviceName?: string;
  appVersion?: string;
  osVersion?: string;
  userAgent?: string;
}

/**
 * Access Token 载荷
 */
export interface AccessTokenPayload {
  userId: string;
  globalRole: string;
  projectRoles: Record<string, string>;
  deviceId: string;
  iat?: number;
  exp?: number;
}

/**
 * Refresh Token 数据（存储在 Redis）
 */
export interface RefreshTokenData {
  token: string;
  userId: string;
  projectName: string;
  deviceInfo: DeviceInfo;
  createdAt: number;
  lastUsedAt: number;
}

/**
 * Token 对
 */
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
