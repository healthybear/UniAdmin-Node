/**
 * 设备信息接口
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
