# 设备管理规范

## 概述
实现多设备登录管理功能，支持查看当前登录设备列表、踢出指定设备等功能。

## 能力定义

### 核心功能
- 获取当前用户的所有登录设备
- 踢出指定设备
- 踢出所有其他设备
- 设备信息展示（平台、设备名称、最后使用时间等）

## 技术规范

### 路由定义

```typescript
// src/routes/device.routes.ts
import { Router } from 'express';
import { asyncHandler } from '@/shared/utils/asyncHandler';
import { requireAuth } from '@/shared/auth/middlewares/authenticate';
import * as deviceController from '@/controllers/device.controller';

const router = Router();

// 获取当前用户的所有登录设备
router.get('/', requireAuth, asyncHandler(deviceController.getDevices));

// 踢出指定设备
router.delete('/:deviceId', requireAuth, asyncHandler(deviceController.removeDevice));

// 踢出所有其他设备（保留当前设备）
router.delete('/', requireAuth, asyncHandler(deviceController.removeOtherDevices));

export default router;
```

### 控制器实现

```typescript
// src/controllers/device.controller.ts
import type { Request, Response } from 'express';
import jwtService from '@/shared/auth/services/jwt.service';
import { successResponse } from '@/shared/utils/response';
import { BusinessError } from '@/shared/errors/BusinessError';
import { ERROR_CODES } from '@/shared/constants/errorCodes';
import { logger } from '@/shared/utils/logger';

/**
 * 获取当前用户的所有登录设备
 * GET /api/devices
 */
export async function getDevices(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const currentDeviceId = req.user!.deviceId;

  // 获取所有设备
  const devices = await jwtService.getUserDevices(userId);

  // 格式化设备信息
  const formattedDevices = devices.map(device => ({
    deviceId: device.deviceInfo.deviceId,
    platform: device.deviceInfo.platform,
    deviceName: device.deviceInfo.deviceName,
    appVersion: device.deviceInfo.appVersion,
    userAgent: device.deviceInfo.userAgent,
    createdAt: new Date(device.createdAt).toISOString(),
    lastUsedAt: new Date(device.lastUsedAt).toISOString(),
    isCurrent: device.deviceInfo.deviceId === currentDeviceId
  }));

  res.json(
    successResponse({
      devices: formattedDevices,
      total: formattedDevices.length
    })
  );
}

/**
 * 踢出指定设备
 * DELETE /api/devices/:deviceId
 */
export async function removeDevice(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const currentDeviceId = req.user!.deviceId;
  const targetDeviceId = req.params.deviceId;

  // 不能踢出当前设备
  if (targetDeviceId === currentDeviceId) {
    throw new BusinessError(
      ERROR_CODES.CANNOT_REMOVE_CURRENT_DEVICE,
      '不能踢出当前设备，请使用登出功能'
    );
  }

  // 验证设备是否存在
  const devices = await jwtService.getUserDevices(userId);
  const deviceExists = devices.some(d => d.deviceInfo.deviceId === targetDeviceId);

  if (!deviceExists) {
    throw new BusinessError(
      ERROR_CODES.DEVICE_NOT_FOUND,
      '设备不存在'
    );
  }

  // 踢出设备
  await jwtService.revokeRefreshToken(userId, targetDeviceId);

  logger.info(`Device removed: user=${userId}, device=${targetDeviceId}`);

  res.json(
    successResponse({
      message: '设备已移除'
    })
  );
}

/**
 * 踢出所有其他设备（保留当前设备）
 * DELETE /api/devices
 */
export async function removeOtherDevices(req: Request, res: Response): Promise<void> {
  const userId = req.user!.userId;
  const currentDeviceId = req.user!.deviceId;

  // 获取所有设备
  const devices = await jwtService.getUserDevices(userId);

  // 踢出除当前设备外的所有设备
  let removedCount = 0;
  for (const device of devices) {
    if (device.deviceInfo.deviceId !== currentDeviceId) {
      await jwtService.revokeRefreshToken(userId, device.deviceInfo.deviceId);
      removedCount++;
    }
  }

  logger.info(`Other devices removed: user=${userId}, count=${removedCount}`);

  res.json(
    successResponse({
      message: `已移除 ${removedCount} 个设备`,
      removedCount
    })
  );
}
```

### 类型定义

```typescript
// src/shared/auth/types/device.types.ts
export interface DeviceInfo {
  platform: 'ios' | 'android' | 'web' | 'wechat-miniprogram';
  deviceId: string;
  deviceName?: string;
  appVersion?: string;
  osVersion?: string;
  userAgent?: string;
}

export interface DeviceListItem {
  deviceId: string;
  platform: string;
  deviceName?: string;
  appVersion?: string;
  userAgent?: string;
  createdAt: string;
  lastUsedAt: string;
  isCurrent: boolean;
}
```

### JWT Service 扩展

```typescript
// src/shared/auth/services/jwt.service.ts
// 添加以下方法到 JWTService 类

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

  // 按最后使用时间倒序排序
  return devices.sort((a, b) => b.lastUsedAt - a.lastUsedAt);
}

/**
 * 获取用户的设备数量
 */
async getUserDeviceCount(userId: string): Promise<number> {
  const redis = redisManager.getClient();
  const pattern = `refresh:${userId}:*`;
  const keys = await redis.keys(pattern);
  return keys.length;
}

/**
 * 检查设备是否存在
 */
async deviceExists(userId: string, deviceId: string): Promise<boolean> {
  const redis = redisManager.getClient();
  const key = this.getRefreshTokenKey(userId, deviceId);
  const exists = await redis.exists(key);
  return exists === 1;
}
```

### 注册路由

```typescript
// src/routes/index.ts
import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import deviceRoutes from './device.routes';
import demoRoutes from '@/projects/demo/routes';

const router = Router();

// 健康检查
router.use('/health', healthRoutes);

// 认证路由
router.use('/auth', authRoutes);

// 设备管理路由
router.use('/devices', deviceRoutes);

// 项目路由
router.use('/demo', demoRoutes);

export default router;
```

### API 文档

#### 1. 获取登录设备列表

**请求**
```http
GET /api/devices
Authorization: Bearer <access-token>
```

**响应**
```json
{
  "success": true,
  "data": {
    "devices": [
      {
        "deviceId": "device-uuid-123",
        "platform": "ios",
        "deviceName": "iPhone 13",
        "appVersion": "1.0.0",
        "createdAt": "2024-01-01T10:00:00.000Z",
        "lastUsedAt": "2024-01-01T12:00:00.000Z",
        "isCurrent": true
      },
      {
        "deviceId": "device-uuid-456",
        "platform": "android",
        "deviceName": "Samsung Galaxy S21",
        "appVersion": "1.0.0",
        "createdAt": "2024-01-01T08:00:00.000Z",
        "lastUsedAt": "2024-01-01T11:00:00.000Z",
        "isCurrent": false
      },
      {
        "deviceId": "device-uuid-789",
        "platform": "web",
        "userAgent": "Mozilla/5.0...",
        "createdAt": "2024-01-01T09:00:00.000Z",
        "lastUsedAt": "2024-01-01T09:30:00.000Z",
        "isCurrent": false
      }
    ],
    "total": 3
  }
}
```

#### 2. 踢出指定设备

**请求**
```http
DELETE /api/devices/device-uuid-456
Authorization: Bearer <access-token>
```

**响应**
```json
{
  "success": true,
  "data": {
    "message": "设备已移除"
  }
}
```

**错误响应**
```json
{
  "success": false,
  "error": {
    "code": 4001,
    "message": "不能踢出当前设备，请使用登出功能"
  }
}
```

#### 3. 踢出所有其他设备

**请求**
```http
DELETE /api/devices
Authorization: Bearer <access-token>
```

**响应**
```json
{
  "success": true,
  "data": {
    "message": "已移除 2 个设备",
    "removedCount": 2
  }
}
```

### 前端集成示例

#### React 示例
```typescript
// components/DeviceManager.tsx
import React, { useState, useEffect } from 'react';
import api from '@/utils/api';

interface Device {
  deviceId: string;
  platform: string;
  deviceName?: string;
  appVersion?: string;
  createdAt: string;
  lastUsedAt: string;
  isCurrent: boolean;
}

export function DeviceManager() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDevices();
  }, []);

  async function loadDevices() {
    try {
      const res = await api.get('/devices');
      setDevices(res.data.data.devices);
    } catch (error) {
      console.error('加载设备列表失败:', error);
    } finally {
      setLoading(false);
    }
  }

  async function removeDevice(deviceId: string) {
    if (!confirm('确定要移除该设备吗？')) return;

    try {
      await api.delete(`/devices/${deviceId}`);
      // 重新加载设备列表
      await loadDevices();
      alert('设备已移除');
    } catch (error) {
      alert('移除设备失败');
    }
  }

  async function removeOtherDevices() {
    if (!confirm('确定要移除所有其他设备吗？')) return;

    try {
      const res = await api.delete('/devices');
      await loadDevices();
      alert(res.data.data.message);
    } catch (error) {
      alert('操作失败');
    }
  }

  if (loading) return <div>加载中...</div>;

  return (
    <div className="device-manager">
      <div className="header">
        <h2>登录设备管理</h2>
        <button onClick={removeOtherDevices}>
          移除所有其他设备
        </button>
      </div>

      <div className="device-list">
        {devices.map(device => (
          <div key={device.deviceId} className="device-item">
            <div className="device-info">
              <div className="platform">{getPlatformName(device.platform)}</div>
              <div className="name">{device.deviceName || '未知设备'}</div>
              <div className="time">
                最后使用: {formatTime(device.lastUsedAt)}
              </div>
              {device.isCurrent && <span className="badge">当前设备</span>}
            </div>
            {!device.isCurrent && (
              <button onClick={() => removeDevice(device.deviceId)}>
                移除
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function getPlatformName(platform: string): string {
  const names: Record<string, string> = {
    ios: 'iOS',
    android: 'Android',
    web: '网页',
    'wechat-miniprogram': '微信小程序'
  };
  return names[platform] || platform;
}

function formatTime(time: string): string {
  const date = new Date(time);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  return `${Math.floor(diff / 86400000)} 天前`;
}
```

#### 小程序示例
```javascript
// pages/devices/devices.js
Page({
  data: {
    devices: [],
    loading: true
  },

  onLoad() {
    this.loadDevices();
  },

  async loadDevices() {
    try {
      const res = await wx.request({
        url: 'https://api.example.com/api/devices',
        header: {
          'Authorization': `Bearer ${wx.getStorageSync('accessToken')}`
        }
      });

      this.setData({
        devices: res.data.data.devices,
        loading: false
      });
    } catch (error) {
      wx.showToast({ title: '加载失败', icon: 'none' });
      this.setData({ loading: false });
    }
  },

  async removeDevice(e) {
    const deviceId = e.currentTarget.dataset.deviceId;

    const res = await wx.showModal({
      title: '确认',
      content: '确定要移除该设备吗？'
    });

    if (!res.confirm) return;

    try {
      await wx.request({
        url: `https://api.example.com/api/devices/${deviceId}`,
        method: 'DELETE',
        header: {
          'Authorization': `Bearer ${wx.getStorageSync('accessToken')}`
        }
      });

      wx.showToast({ title: '设备已移除' });
      this.loadDevices();
    } catch (error) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  async removeOtherDevices() {
    const res = await wx.showModal({
      title: '确认',
      content: '确定要移除所有其他设备吗？'
    });

    if (!res.confirm) return;

    try {
      const result = await wx.request({
        url: 'https://api.example.com/api/devices',
        method: 'DELETE',
        header: {
          'Authorization': `Bearer ${wx.getStorageSync('accessToken')}`
        }
      });

      wx.showToast({ title: result.data.data.message });
      this.loadDevices();
    } catch (error) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});
```

### 错误码定义

```typescript
// src/shared/constants/errorCodes.ts
export const ERROR_CODES = {
  // ... 其他错误码
  
  // 设备管理错误码 (4000-4099)
  DEVICE_NOT_FOUND: 4001,
  CANNOT_REMOVE_CURRENT_DEVICE: 4002
};
```

### 安全考虑

1. **权限验证**
   - 只能管理自己的设备
   - 不能踢出当前设备（防止误操作）

2. **设备识别**
   - 使用唯一的 deviceId
   - 记录设备信息（平台、名称、版本等）

3. **操作日志**
   - 记录所有设备管理操作
   - 便于安全审计

4. **通知机制**（可选）
   - 设备被踢出时发送通知
   - 新设备登录时发送通知

### 高级功能（可选）

#### 1. 设备数量限制
```typescript
// 在登录时检查设备数量
const deviceCount = await jwtService.getUserDeviceCount(user._id);
const maxDevices = 5;

if (deviceCount >= maxDevices) {
  // 自动移除最旧的设备
  const devices = await jwtService.getUserDevices(user._id);
  const oldestDevice = devices[devices.length - 1];
  await jwtService.revokeRefreshToken(user._id, oldestDevice.deviceInfo.deviceId);
}
```

#### 2. 可信设备
```typescript
// 标记可信设备，可信设备的 token 有效期更长
interface DeviceInfo {
  // ... 其他字段
  trusted: boolean;
}

// 生成 token 时根据是否可信设置不同的过期时间
const expiresIn = deviceInfo.trusted ? '30d' : '7d';
```

#### 3. 设备位置记录
```typescript
// 记录设备的 IP 地址和地理位置
interface DeviceInfo {
  // ... 其他字段
  ipAddress?: string;
  location?: {
    country: string;
    city: string;
  };
}
```

## 文件清单

```
src/
├─ routes/
│   ├─ device.routes.ts        # 设备管理路由
│   └─ index.ts                # 路由聚合（更新）
├─ controllers/
│   └─ device.controller.ts    # 设备管理控制器
└─ shared/
    └─ auth/
        ├─ types/
        │   └─ device.types.ts # 设备类型定义
        └─ services/
            └─ jwt.service.ts  # JWT 服务（扩展）
```

## 验收标准

- [ ] 设备管理路由定义完整
- [ ] 设备管理控制器实现完整
- [ ] 支持获取登录设备列表
- [ ] 支持踢出指定设备
- [ ] 支持踢出所有其他设备
- [ ] 不能踢出当前设备
- [ ] 设备信息格式化正确
- [ ] 添加完整的错误处理
- [ ] 添加完整的日志记录
- [ ] 添加完整的 TypeScript 类型定义
- [ ] 通过所有测试用例
