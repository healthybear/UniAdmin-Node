# 认证路由规范

## 概述
实现认证相关的 API 路由，包括手机号验证码登录、微信小程序登录、token 刷新、登出等功能。

## 能力定义

### 核心功能
- 发送短信验证码
- 手机号验证码登录
- 微信小程序登录
- 刷新 Access Token
- 登出（单设备/所有设备）
- 获取当前用户信息

## 技术规范

### 路由定义

```typescript
// src/routes/auth.routes.ts
import { Router } from 'express';
import { asyncHandler } from '@/shared/utils/asyncHandler';
import { requireAuth } from '@/shared/auth/middlewares/authenticate';
import * as authController from '@/controllers/auth.controller';

const router = Router();

// 发送短信验证码
router.post('/sms/send', asyncHandler(authController.sendSMS));

// 手机号验证码登录
router.post('/login/phone', asyncHandler(authController.loginByPhone));

// 微信小程序登录
router.post('/login/wechat', asyncHandler(authController.loginByWechat));

// 刷新 token
router.post('/refresh', asyncHandler(authController.refreshToken));

// 登出（当前设备）
router.post('/logout', requireAuth, asyncHandler(authController.logout));

// 登出所有设备
router.post('/logout/all', requireAuth, asyncHandler(authController.logoutAll));

// 获取当前用户信息
router.get('/me', requireAuth, asyncHandler(authController.getCurrentUser));

export default router;
```

### 控制器实现

```typescript
// src/controllers/auth.controller.ts
import type { Request, Response } from 'express';
import { z } from 'zod';
import { User } from '@/shared/models/User';
import smsService from '@/shared/auth/services/sms.service';
import wechatService from '@/shared/auth/services/wechat.service';
import jwtService from '@/shared/auth/services/jwt.service';
import { successResponse } from '@/shared/utils/response';
import { Validator } from '@/shared/utils/validator';
import { BusinessError } from '@/shared/errors/BusinessError';
import { ERROR_CODES } from '@/shared/constants/errorCodes';
import { logger } from '@/shared/utils/logger';

// ============ 请求验证 Schema ============

const sendSMSSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确')
});

const loginByPhoneSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确'),
  code: z.string().length(6, '验证码必须是6位数字'),
  deviceInfo: z.object({
    platform: z.string(),
    deviceId: z.string(),
    appVersion: z.string().optional(),
    osVersion: z.string().optional()
  })
});

const loginByWechatSchema = z.object({
  code: z.string().min(1, '微信 code 不能为空'),
  appKey: z.string().optional().default('default'),
  deviceInfo: z.object({
    platform: z.string(),
    deviceId: z.string(),
    appVersion: z.string().optional(),
    osVersion: z.string().optional()
  })
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token 不能为空')
});

// ============ 控制器方法 ============

/**
 * 发送短信验证码
 * POST /api/auth/sms/send
 */
export async function sendSMS(req: Request, res: Response): Promise<void> {
  const { phone } = Validator.validate(sendSMSSchema, req.body);

  await smsService.sendVerificationCode(phone);

  res.json(
    successResponse({
      message: '验证码已发送'
    })
  );
}

/**
 * 手机号验证码登录
 * POST /api/auth/login/phone
 */
export async function loginByPhone(req: Request, res: Response): Promise<void> {
  const { phone, code, deviceInfo } = Validator.validate(loginByPhoneSchema, req.body);

  // 1. 验证验证码
  await smsService.verifyCode(phone, code);

  // 2. 查找或创建用户
  let user = await User.findByPhone(phone);
  
  if (!user) {
    user = await User.create({
      phone,
      globalRole: 'user',
      status: 'active'
    });
    logger.info(`New user created: ${user._id}`);
  }

  // 检查用户状态
  if (user.status === 'banned') {
    throw new BusinessError(ERROR_CODES.USER_BANNED, '账号已被封禁');
  }

  if (user.status === 'deleted') {
    throw new BusinessError(ERROR_CODES.USER_DELETED, '账号已被删除');
  }

  // 3. 更新最后登录时间
  user.updateLastLogin();
  await user.save();

  // 4. 生成 token
  const tokens = await jwtService.generateTokenPair(user, deviceInfo);

  logger.info(`User logged in: ${user._id}, device: ${deviceInfo.deviceId}`);

  res.json(
    successResponse({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
      user: user.toSafeJSON()
    })
  );
}

/**
 * 微信小程序登录
 * POST /api/auth/login/wechat
 */
export async function loginByWechat(req: Request, res: Response): Promise<void> {
  const { code, appKey, deviceInfo } = Validator.validate(loginByWechatSchema, req.body);

  // 1. 通过 code 换取 openId
  const wechatData = await wechatService.login(code, appKey);

  // 2. 查找或创建用户
  let user = await User.findByWechatOpenId(wechatData.openid);
  
  if (!user) {
    user = await User.create({
      wechatOpenId: wechatData.openid,
      wechatUnionId: wechatData.unionid,
      globalRole: 'user',
      status: 'active'
    });
    logger.info(`New user created via WeChat: ${user._id}`);
  } else {
    // 更新 unionId（如果有）
    if (wechatData.unionid && !user.wechatUnionId) {
      user.wechatUnionId = wechatData.unionid;
    }
  }

  // 检查用户状态
  if (user.status === 'banned') {
    throw new BusinessError(ERROR_CODES.USER_BANNED, '账号已被封禁');
  }

  if (user.status === 'deleted') {
    throw new BusinessError(ERROR_CODES.USER_DELETED, '账号已被删除');
  }

  // 3. 更新最后登录时间
  user.updateLastLogin();
  await user.save();

  // 4. 生成 token
  const tokens = await jwtService.generateTokenPair(user, deviceInfo);

  logger.info(`User logged in via WeChat: ${user._id}, device: ${deviceInfo.deviceId}`);

  res.json(
    successResponse({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
      user: user.toSafeJSON()
    })
  );
}

/**
 * 刷新 Access Token
 * POST /api/auth/refresh
 */
export async function refreshToken(req: Request, res: Response): Promise<void> {
  const { refreshToken } = Validator.validate(refreshTokenSchema, req.body);

  // 刷新 token
  const tokens = await jwtService.refreshAccessToken(refreshToken);

  res.json(
    successResponse({
      accessToken: tokens.accessToken,
      expiresIn: tokens.expiresIn
    })
  );
}

/**
 * 登出（当前设备）
 * POST /api/auth/logout
 */
export async function logout(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const deviceId = req.user!.deviceId;

  // 删除当前设备的 refresh token
  await jwtService.revokeRefreshToken(userId, deviceId);

  logger.info(`User logged out: ${userId}, device: ${deviceId}`);

  res.json(
    successResponse({
      message: '登出成功'
    })
  );
}

/**
 * 登出所有设备
 * POST /api/auth/logout/all
 */
export async function logoutAll(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;

  // 删除所有设备的 refresh token
  await jwtService.revokeAllRefreshTokens(userId);

  logger.info(`User logged out from all devices: ${userId}`);

  res.json(
    successResponse({
      message: '已登出所有设备'
    })
  );
}

/**
 * 获取当前用户信息
 * GET /api/auth/me
 */
export async function getCurrentUser(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;

  const user = await User.findById(userId);

  if (!user) {
    throw new BusinessError(ERROR_CODES.USER_NOT_FOUND, '用户不存在');
  }

  res.json(
    successResponse({
      user: user.toSafeJSON()
    })
  );
}
```

### 注册路由

```typescript
// src/routes/index.ts
import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import demoRoutes from '@/projects/demo/routes';

const router = Router();

// 健康检查
router.use('/health', healthRoutes);

// 认证路由
router.use('/auth', authRoutes);

// 项目路由
router.use('/demo', demoRoutes);

export default router;
```

### API 文档

#### 1. 发送短信验证码

**请求**
```http
POST /api/auth/sms/send
Content-Type: application/json

{
  "phone": "13800138000"
}
```

**响应**
```json
{
  "success": true,
  "data": {
    "message": "验证码已发送"
  }
}
```

**错误响应**
```json
{
  "success": false,
  "error": {
    "code": 3002,
    "message": "发送过于频繁，请 45 秒后再试"
  }
}
```

#### 2. 手机号验证码登录

**请求**
```http
POST /api/auth/login/phone
Content-Type: application/json

{
  "phone": "13800138000",
  "code": "123456",
  "deviceInfo": {
    "platform": "ios",
    "deviceId": "device-uuid-123",
    "appVersion": "1.0.0",
    "osVersion": "iOS 15.0"
  }
}
```

**响应**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "refresh-token-uuid",
    "expiresIn": 900,
    "user": {
      "id": "user-id",
      "phone": "138****8000",
      "nickname": "用户昵称",
      "avatar": "https://...",
      "globalRole": "user",
      "projectRoles": {},
      "status": "active",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "lastLoginAt": "2024-01-01T12:00:00.000Z"
    }
  }
}
```

#### 3. 微信小程序登录

**请求**
```http
POST /api/auth/login/wechat
Content-Type: application/json

{
  "code": "wechat-code-from-wx.login",
  "appKey": "default",
  "deviceInfo": {
    "platform": "wechat-miniprogram",
    "deviceId": "device-uuid-123",
    "appVersion": "1.0.0"
  }
}
```

**响应**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "refresh-token-uuid",
    "expiresIn": 900,
    "user": {
      "id": "user-id",
      "wechatOpenId": "oABC****xyz",
      "nickname": "微信用户",
      "avatar": "https://...",
      "globalRole": "user",
      "projectRoles": {},
      "status": "active",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "lastLoginAt": "2024-01-01T12:00:00.000Z"
    }
  }
}
```

#### 4. 刷新 Token

**请求**
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "refresh-token-uuid"
}
```

**响应**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 900
  }
}
```

#### 5. 登出（当前设备）

**请求**
```http
POST /api/auth/logout
Authorization: Bearer <access-token>
```

**响应**
```json
{
  "success": true,
  "data": {
    "message": "登出成功"
  }
}
```

#### 6. 登出所有设备

**请求**
```http
POST /api/auth/logout/all
Authorization: Bearer <access-token>
```

**响应**
```json
{
  "success": true,
  "data": {
    "message": "已登出所有设备"
  }
}
```

#### 7. 获取当前用户信息

**请求**
```http
GET /api/auth/me
Authorization: Bearer <access-token>
```

**响应**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "phone": "138****8000",
      "nickname": "用户昵称",
      "avatar": "https://...",
      "globalRole": "user",
      "projectRoles": {
        "project-1": "admin",
        "project-2": "member"
      },
      "status": "active",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "lastLoginAt": "2024-01-01T12:00:00.000Z"
    }
  }
}
```

### 错误码定义

```typescript
// src/shared/constants/errorCodes.ts
export const ERROR_CODES = {
  // ... 其他错误码
  
  // 用户相关错误码 (1000-1099)
  USER_NOT_FOUND: 1005,
  USER_BANNED: 1006,
  USER_DELETED: 1007
};
```

### 客户端集成示例

#### 小程序端
```javascript
// utils/auth.js

// 1. 微信登录
async function wechatLogin() {
  try {
    // 获取 code
    const { code } = await wx.login();
    
    // 发送到后端
    const res = await wx.request({
      url: 'https://api.example.com/api/auth/login/wechat',
      method: 'POST',
      data: {
        code,
        deviceInfo: {
          platform: 'wechat-miniprogram',
          deviceId: getDeviceId(),
          appVersion: '1.0.0'
        }
      }
    });

    // 保存 token
    wx.setStorageSync('accessToken', res.data.data.accessToken);
    wx.setStorageSync('refreshToken', res.data.data.refreshToken);
    
    return res.data.data.user;
  } catch (error) {
    console.error('登录失败:', error);
    throw error;
  }
}

// 2. 刷新 token
async function refreshToken() {
  const refreshToken = wx.getStorageSync('refreshToken');
  
  try {
    const res = await wx.request({
      url: 'https://api.example.com/api/auth/refresh',
      method: 'POST',
      data: { refreshToken }
    });

    // 更新 access token
    wx.setStorageSync('accessToken', res.data.data.accessToken);
    
    return res.data.data.accessToken;
  } catch (error) {
    // refresh token 也过期了，需要重新登录
    wx.removeStorageSync('accessToken');
    wx.removeStorageSync('refreshToken');
    throw error;
  }
}

// 3. 请求拦截器（自动刷新 token）
async function request(options) {
  const accessToken = wx.getStorageSync('accessToken');
  
  // 添加 token
  options.header = {
    ...options.header,
    'Authorization': `Bearer ${accessToken}`
  };

  try {
    const res = await wx.request(options);
    return res;
  } catch (error) {
    // token 过期，尝试刷新
    if (error.statusCode === 401 && error.data.error.code === 1002) {
      try {
        await refreshToken();
        // 重试原请求
        return await wx.request(options);
      } catch (refreshError) {
        // 刷新失败，跳转到登录页
        wx.redirectTo({ url: '/pages/login/login' });
        throw refreshError;
      }
    }
    throw error;
  }
}
```

#### Web 端
```typescript
// utils/auth.ts
import axios from 'axios';

const api = axios.create({
  baseURL: 'https://api.example.com/api'
});

// 请求拦截器
api.interceptors.request.use(config => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截器（自动刷新 token）
api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;

    // token 过期，尝试刷新
    if (error.response?.status === 401 && 
        error.response?.data?.error?.code === 1002 &&
        !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const res = await axios.post('/api/auth/refresh', { refreshToken });
        
        const { accessToken } = res.data.data;
        localStorage.setItem('accessToken', accessToken);

        // 重试原请求
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // 刷新失败，跳转到登录页
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
```

## 文件清单

```
src/
├─ routes/
│   ├─ auth.routes.ts          # 认证路由
│   └─ index.ts                # 路由聚合（更新）
└─ controllers/
    └─ auth.controller.ts      # 认证控制器
```

## 验收标准

- [ ] 所有路由定义完整
- [ ] 所有控制器方法实现完整
- [ ] 支持发送短信验证码
- [ ] 支持手机号验证码登录
- [ ] 支持微信小程序登录
- [ ] 支持刷新 token
- [ ] 支持登出（单设备/所有设备）
- [ ] 支持获取当前用户信息
- [ ] 添加完整的请求验证（Zod）
- [ ] 添加完整的错误处理
- [ ] 添加完整的日志记录
- [ ] 通过所有测试用例
