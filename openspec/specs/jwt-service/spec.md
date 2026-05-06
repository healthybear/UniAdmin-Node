# JWT 服务规范

## 概述
实现 JWT token 的生成、验证、解析和刷新功能，支持 Access Token 和 Refresh Token 双 token 机制。

## 能力定义

### 核心功能
- 生成 Access Token（JWT 格式，15 分钟有效）
- 生成 Refresh Token（随机字符串，存储在 Redis，7 天有效）
- 验证 Access Token
- 解析 Token payload
- 刷新 Access Token
- 撤销 Refresh Token

## 技术规范

### 依赖包
```json
{
  "jsonwebtoken": "^9.0.2",
  "@types/jsonwebtoken": "^9.0.5"
}
```

### 配置结构
```typescript
// config/default.ts
export default {
  auth: {
    jwt: {
      secret: '',  // 必须通过环境变量设置，至少 32 字节
      accessTokenExpiry: '15m',
      refreshTokenExpiry: '7d'
    }
  }
};
```

### 环境变量
```
JWT_SECRET=your-super-secret-key-at-least-32-bytes-long
```

### 类型定义

```typescript
// src/shared/auth/types/token.types.ts
export interface AccessTokenPayload {
  userId: string;
  globalRole: string;
  projectRoles: Record<string, string>;
  iat: number;  // issued at
  exp: number;  // expiration
}

export interface RefreshTokenData {
  token: string;
  userId: string;
  deviceInfo: DeviceInfo;
  createdAt: number;
  lastUsedAt: number;
}

export interface DeviceInfo {
  platform: 'ios' | 'android' | 'web' | 'wechat-miniprogram';
  deviceId: string;
  deviceName?: string;
  appVersion?: string;
  userAgent?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}
```

### 服务实现

```typescript
// src/shared/auth/services/jwt.service.ts
import jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import config from '@/config';
import redisManager from '@/shared/redis';
import { logger } from '@/shared/utils/logger';
import type { 
  AccessTokenPayload, 
  RefreshTokenData, 
  DeviceInfo, 
  TokenPair 
} from '../types/token.types';
import type { IUser } from '@/shared/models/User';

class JWTService {
  private readonly secret: string;
  private readonly accessTokenExpiry: string;
  private readonly refreshTokenExpiry: number; // 秒

  constructor() {
    this.secret = config.auth.jwt.secret;
    this.accessTokenExpiry = config.auth.jwt.accessTokenExpiry;
    this.refreshTokenExpiry = this.parseExpiry(config.auth.jwt.refreshTokenExpiry);

    if (!this.secret || this.secret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long');
    }
  }

  /**
   * 解析过期时间字符串为秒数
   */
  private parseExpiry(expiry: string): number {
    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) throw new Error(`Invalid expiry format: ${expiry}`);

    const value = parseInt(match[1]);
    const unit = match[2];

    const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
    return value * multipliers[unit];
  }

  /**
   * 生成 Access Token
   */
  generateAccessToken(user: IUser): string {
    const payload: Omit<AccessTokenPayload, 'iat' | 'exp'> = {
      userId: user._id.toString(),
      globalRole: user.globalRole,
      projectRoles: Object.fromEntries(user.projectRoles)
    };

    return jwt.sign(payload, this.secret, {
      expiresIn: this.accessTokenExpiry
    });
  }

  /**
   * 生成 Refresh Token 并存储到 Redis
   */
  async generateRefreshToken(
    user: IUser,
    deviceInfo: DeviceInfo
  ): Promise<string> {
    const token = randomBytes(32).toString('hex');
    const redis = redisManager.getClient();

    const tokenData: RefreshTokenData = {
      token,
      userId: user._id.toString(),
      deviceInfo,
      createdAt: Date.now(),
      lastUsedAt: Date.now()
    };

    const key = this.getRefreshTokenKey(user._id.toString(), deviceInfo.deviceId);
    
    await redis.setex(
      key,
      this.refreshTokenExpiry,
      JSON.stringify(tokenData)
    );

    logger.info(`Refresh token generated for user ${user._id}, device ${deviceInfo.deviceId}`);

    return token;
  }

  /**
   * 生成 Token 对（Access Token + Refresh Token）
   */
  async generateTokenPair(
    user: IUser,
    deviceInfo: DeviceInfo
  ): Promise<TokenPair> {
    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user, deviceInfo);

    return { accessToken, refreshToken };
  }

  /**
   * 验证 Access Token
   */
  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      const payload = jwt.verify(token, this.secret) as AccessTokenPayload;
      return payload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error('ACCESS_TOKEN_EXPIRED');
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('ACCESS_TOKEN_INVALID');
      }
      throw error;
    }
  }

  /**
   * 解析 Access Token（不验证签名和过期时间）
   */
  decodeAccessToken(token: string): AccessTokenPayload | null {
    try {
      return jwt.decode(token) as AccessTokenPayload;
    } catch (error) {
      return null;
    }
  }

  /**
   * 验证 Refresh Token
   */
  async verifyRefreshToken(
    token: string,
    userId: string,
    deviceId: string
  ): Promise<RefreshTokenData> {
    const redis = redisManager.getClient();
    const key = this.getRefreshTokenKey(userId, deviceId);

    const data = await redis.get(key);
    if (!data) {
      throw new Error('REFRESH_TOKEN_INVALID');
    }

    const tokenData: RefreshTokenData = JSON.parse(data);

    if (tokenData.token !== token) {
      throw new Error('REFRESH_TOKEN_INVALID');
    }

    return tokenData;
  }

  /**
   * 刷新 Access Token
   */
  async refreshAccessToken(
    refreshToken: string,
    userId: string,
    deviceId: string
  ): Promise<string> {
    // 验证 Refresh Token
    const tokenData = await this.verifyRefreshToken(refreshToken, userId, deviceId);

    // 更新最后使用时间
    tokenData.lastUsedAt = Date.now();
    const redis = redisManager.getClient();
    const key = this.getRefreshTokenKey(userId, deviceId);
    
    const ttl = await redis.ttl(key);
    await redis.setex(key, ttl, JSON.stringify(tokenData));

    // 生成新的 Access Token
    // 注意：这里需要从数据库获取最新的用户信息
    const { User } = await import('@/shared/models/User');
    const user = await User.findById(userId);
    
    if (!user || user.status === 'banned') {
      throw new Error('USER_NOT_FOUND_OR_BANNED');
    }

    return this.generateAccessToken(user);
  }

  /**
   * 撤销 Refresh Token（登出）
   */
  async revokeRefreshToken(userId: string, deviceId: string): Promise<void> {
    const redis = redisManager.getClient();
    const key = this.getRefreshTokenKey(userId, deviceId);
    
    await redis.del(key);
    logger.info(`Refresh token revoked for user ${userId}, device ${deviceId}`);
  }

  /**
   * 撤销用户的所有 Refresh Token（踢出所有设备）
   */
  async revokeAllRefreshTokens(userId: string): Promise<void> {
    const redis = redisManager.getClient();
    const pattern = `refresh:${userId}:*`;
    
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
      logger.info(`All refresh tokens revoked for user ${userId}, count: ${keys.length}`);
    }
  }

  /**
   * 获取用户的所有登录设备
   */
  async getUserDevices(userId: string): Promise<RefreshTokenData[]> {
    const redis = redisManager.getClient();
    const pattern = `refresh:${userId}:*`;
    
    const keys = await redis.keys(pattern);
    const devices: RefreshTokenData[] = [];

    for (const key of keys) {
      const data = await redis.get(key);
      if (data) {
        devices.push(JSON.parse(data));
      }
    }

    return devices.sort((a, b) => b.lastUsedAt - a.lastUsedAt);
  }

  /**
   * 生成 Refresh Token 的 Redis key
   */
  private getRefreshTokenKey(userId: string, deviceId: string): string {
    return `refresh:${userId}:${deviceId}`;
  }
}

export const jwtService = new JWTService();
export default jwtService;
```

### 使用示例

#### 1. 登录时生成 Token
```typescript
import jwtService from '@/shared/auth/services/jwt.service';

// 用户登录成功后
const tokenPair = await jwtService.generateTokenPair(user, {
  platform: 'ios',
  deviceId: 'device-uuid-123',
  deviceName: 'iPhone 13',
  appVersion: '1.0.0'
});

// 返回给客户端
res.json({
  accessToken: tokenPair.accessToken,
  refreshToken: tokenPair.refreshToken,
  user: user.toSafeJSON()
});
```

#### 2. 验证 Access Token（中间件中）
```typescript
try {
  const payload = jwtService.verifyAccessToken(token);
  req.user = payload;
  next();
} catch (error) {
  if (error.message === 'ACCESS_TOKEN_EXPIRED') {
    return res.status(401).json({ message: 'Token 已过期，请刷新' });
  }
  return res.status(401).json({ message: 'Token 无效' });
}
```

#### 3. 刷新 Access Token
```typescript
const newAccessToken = await jwtService.refreshAccessToken(
  refreshToken,
  userId,
  deviceId
);

res.json({ accessToken: newAccessToken });
```

#### 4. 登出
```typescript
await jwtService.revokeRefreshToken(userId, deviceId);
res.json({ message: '登出成功' });
```

#### 5. 踢出所有设备
```typescript
await jwtService.revokeAllRefreshTokens(userId);
res.json({ message: '已踢出所有设备' });
```

#### 6. 查看登录设备
```typescript
const devices = await jwtService.getUserDevices(userId);
res.json({ devices });
```

### 安全考虑

1. **JWT Secret**
   - 必须至少 32 字节
   - 使用强随机字符串
   - 通过环境变量配置，不提交到代码仓库

2. **Token 过期时间**
   - Access Token 短期有效（15 分钟）
   - Refresh Token 长期有效（7 天）
   - 可根据业务需求调整

3. **Refresh Token 存储**
   - 存储在 Redis，可随时撤销
   - 包含设备信息，支持设备管理
   - 记录最后使用时间，便于审计

4. **Token 传输**
   - 使用 HTTPS 传输
   - Access Token 放在 Authorization header
   - Refresh Token 可以放在 HTTP-only cookie 或请求体

### 错误处理

```typescript
// 自定义错误类型
export class TokenError extends Error {
  constructor(
    public code: string,
    message: string
  ) {
    super(message);
    this.name = 'TokenError';
  }
}

// 错误码
export const TOKEN_ERRORS = {
  ACCESS_TOKEN_EXPIRED: new TokenError('ACCESS_TOKEN_EXPIRED', 'Access Token 已过期'),
  ACCESS_TOKEN_INVALID: new TokenError('ACCESS_TOKEN_INVALID', 'Access Token 无效'),
  REFRESH_TOKEN_INVALID: new TokenError('REFRESH_TOKEN_INVALID', 'Refresh Token 无效或已过期'),
  USER_NOT_FOUND_OR_BANNED: new TokenError('USER_NOT_FOUND_OR_BANNED', '用户不存在或已被封禁')
};
```

## 文件清单

```
src/
└─ shared/
    └─ auth/
        ├─ types/
        │   └─ token.types.ts      # Token 类型定义
        └─ services/
            └─ jwt.service.ts      # JWT 服务实现
```

## 验收标准

- [ ] JWTService 类实现完整
- [ ] 支持生成 Access Token 和 Refresh Token
- [ ] 支持验证和解析 Token
- [ ] 支持刷新 Access Token
- [ ] 支持撤销 Refresh Token
- [ ] 支持设备管理功能
- [ ] JWT Secret 验证（至少 32 字节）
- [ ] 添加完整的错误处理
- [ ] 添加完整的 TypeScript 类型定义
- [ ] 通过所有测试用例
