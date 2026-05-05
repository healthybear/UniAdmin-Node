# 认证鉴权 API 文档

本文档详细说明了认证鉴权系统的所有 API 接口。

## 目录

- [认证流程](#认证流程)
- [请求头说明](#请求头说明)
- [认证接口](#认证接口)
- [设备管理接口](#设备管理接口)
- [错误码说明](#错误码说明)

---

## 认证流程

### 手机号登录流程

```
1. 客户端请求发送验证码 → POST /api/auth/send-code
2. 用户输入验证码
3. 客户端提交登录请求 → POST /api/auth/login/phone
4. 服务器返回 accessToken 和 refreshToken
5. 客户端使用 accessToken 访问受保护的接口
6. accessToken 过期后使用 refreshToken 刷新 → POST /api/auth/refresh
```

### 微信小程序登录流程

```
1. 客户端调用 wx.login() 获取 code
2. 客户端提交登录请求 → POST /api/auth/login/wechat
3. 服务器返回 accessToken 和 refreshToken
4. 后续流程同手机号登录
```

### Token 说明

- **Access Token**: 
  - 有效期：15 分钟
  - 用途：访问受保护的 API
  - 格式：JWT
  - 传递方式：`Authorization: Bearer <token>`

- **Refresh Token**: 
  - 有效期：7 天
  - 用途：刷新 Access Token
  - 格式：UUID
  - 存储：Redis
  - 与设备绑定：每个设备有独立的 Refresh Token

---

## 请求头说明

### 通用请求头

| 请求头 | 必填 | 说明 | 示例 |
|--------|------|------|------|
| `Content-Type` | 是 | 内容类型 | `application/json` |
| `Authorization` | 部分 | 访问令牌 | `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `X-Device-Id` | 推荐 | 设备唯一标识 | `550e8400-e29b-41d4-a716-446655440000` |
| `X-Device-Type` | 推荐 | 设备类型 | `ios`, `android`, `web`, `wechat` |

**说明：**
- `Authorization` 在需要认证的接口中必填
- `X-Device-Id` 用于多设备管理，建议客户端生成 UUID 并持久化
- `X-Device-Type` 用于区分设备类型

---

## 认证接口

### 1. 发送验证码

发送短信验证码到指定手机号。

**接口地址**

```
POST /api/auth/send-code
```

**请求参数**

```json
{
  "phone": "13800138000"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | string | 是 | 手机号（11位） |

**成功响应**

```json
{
  "code": 0,
  "message": "验证码已发送",
  "data": null,
  "timestamp": 1714348800000
}
```

**错误响应**

```json
{
  "code": 1104,
  "message": "发送验证码过于频繁，请稍后再试",
  "timestamp": 1714348800000
}
```

**频率限制**

- 同一手机号：60 秒内只能发送一次
- 验证码有效期：5 分钟
- 验证码错误次数限制：5 次

---

### 2. 手机号登录

使用手机号和验证码登录。

**接口地址**

```
POST /api/auth/login/phone
```

**请求头**

```
Content-Type: application/json
X-Device-Id: device-uuid
X-Device-Type: ios
```

**请求参数**

```json
{
  "phone": "13800138000",
  "code": "123456",
  "projectName": "demo"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | string | 是 | 手机号 |
| code | string | 是 | 验证码（6位数字） |
| projectName | string | 是 | 项目名称 |

**成功响应**

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000",
    "expiresIn": 900,
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "phone": "13800138000",
      "nickname": "用户昵称",
      "avatarUrl": "https://example.com/avatar.jpg",
      "globalRole": "user",
      "projectRoles": {
        "demo": "member"
      },
      "status": "active"
    }
  },
  "timestamp": 1714348800000
}
```

**响应字段说明**

| 字段 | 类型 | 说明 |
|------|------|------|
| accessToken | string | 访问令牌，有效期 15 分钟 |
| refreshToken | string | 刷新令牌，有效期 7 天 |
| expiresIn | number | accessToken 过期时间（秒） |
| user.id | string | 用户 ID |
| user.phone | string | 手机号 |
| user.nickname | string | 昵称 |
| user.avatarUrl | string | 头像 URL |
| user.globalRole | string | 全局角色：user/admin/super_admin |
| user.projectRoles | object | 项目角色映射 |
| user.status | string | 账号状态：active/inactive/banned |

**错误响应**

```json
{
  "code": 1101,
  "message": "验证码无效或已过期",
  "timestamp": 1714348800000
}
```

---

### 3. 微信小程序登录

使用微信小程序 code 登录。

**接口地址**

```
POST /api/auth/login/wechat
```

**请求头**

```
Content-Type: application/json
X-Device-Id: device-uuid
X-Device-Type: wechat
```

**请求参数**

```json
{
  "code": "071234567890abcdef",
  "projectName": "demo"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| code | string | 是 | 微信登录 code（wx.login 获取） |
| projectName | string | 是 | 项目名称 |

**成功响应**

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000",
    "expiresIn": 900,
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "wechatOpenid": "oABC123456789",
      "nickname": "微信用户",
      "avatarUrl": "https://example.com/avatar.jpg",
      "globalRole": "user",
      "projectRoles": {
        "demo": "member"
      },
      "status": "active"
    }
  },
  "timestamp": 1714348800000
}
```

**错误响应**

```json
{
  "code": 1202,
  "message": "微信 code 无效或已过期",
  "timestamp": 1714348800000
}
```

---

### 4. 刷新 Token

使用 Refresh Token 刷新 Access Token。

**接口地址**

```
POST /api/auth/refresh
```

**请求头**

```
Content-Type: application/json
X-Device-Id: device-uuid
```

**请求参数**

```json
{
  "refreshToken": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "507f1f77bcf86cd799439011"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| refreshToken | string | 是 | 刷新令牌 |
| userId | string | 是 | 用户 ID |

**成功响应**

```json
{
  "code": 0,
  "message": "Token 刷新成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 900
  },
  "timestamp": 1714348800000
}
```

**错误响应**

```json
{
  "code": 1002,
  "message": "Refresh token 无效或已过期",
  "timestamp": 1714348800000
}
```

**注意事项**

- Refresh Token 与设备绑定，必须传递正确的 `X-Device-Id`
- Refresh Token 使用后会更新最后使用时间
- Refresh Token 过期后需要重新登录

---

### 5. 登出

登出当前设备，撤销 Refresh Token。

**接口地址**

```
POST /api/auth/logout
```

**请求头**

```
Authorization: Bearer <access-token>
X-Device-Id: device-uuid
```

**请求参数**

无

**成功响应**

```json
{
  "code": 0,
  "message": "登出成功",
  "data": null,
  "timestamp": 1714348800000
}
```

**说明**

- 登出后当前设备的 Refresh Token 将被撤销
- Access Token 仍然有效直到过期（15 分钟）
- 如需立即失效，客户端应删除本地存储的 Token

---

### 6. 获取当前用户信息

获取当前登录用户的详细信息。

**接口地址**

```
GET /api/auth/me?projectName=demo
```

**请求头**

```
Authorization: Bearer <access-token>
```

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| projectName | string | 否 | 项目名称，默认 demo |

**成功响应**

```json
{
  "code": 0,
  "message": "成功",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "phone": "13800138000",
    "wechatOpenid": "oABC123456789",
    "nickname": "用户昵称",
    "avatarUrl": "https://example.com/avatar.jpg",
    "globalRole": "user",
    "projectRoles": {
      "demo": "member",
      "project2": "admin"
    },
    "status": "active",
    "lastLoginAt": "2024-05-06T08:30:00.000Z",
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "timestamp": 1714348800000
}
```

---

## 设备管理接口

### 1. 获取登录设备列表

获取当前用户所有登录设备的列表。

**接口地址**

```
GET /api/devices
```

**请求头**

```
Authorization: Bearer <access-token>
X-Device-Id: device-uuid
```

**请求参数**

无

**成功响应**

```json
{
  "code": 0,
  "message": "获取设备列表成功",
  "data": {
    "devices": [
      {
        "deviceId": "device-uuid-1",
        "platform": "ios",
        "deviceName": "iPhone 13 Pro",
        "appVersion": "1.0.0",
        "userAgent": "Mozilla/5.0...",
        "createdAt": "2024-05-01T10:00:00.000Z",
        "lastUsedAt": "2024-05-06T08:30:00.000Z",
        "isCurrent": true
      },
      {
        "deviceId": "device-uuid-2",
        "platform": "android",
        "deviceName": "Xiaomi 12",
        "appVersion": "1.0.0",
        "userAgent": "Mozilla/5.0...",
        "createdAt": "2024-04-20T15:00:00.000Z",
        "lastUsedAt": "2024-05-05T20:00:00.000Z",
        "isCurrent": false
      }
    ],
    "total": 2
  },
  "timestamp": 1714348800000
}
```

**响应字段说明**

| 字段 | 类型 | 说明 |
|------|------|------|
| deviceId | string | 设备唯一标识 |
| platform | string | 设备平台：ios/android/web/wechat |
| deviceName | string | 设备名称 |
| appVersion | string | 应用版本 |
| userAgent | string | User-Agent |
| createdAt | string | 首次登录时间 |
| lastUsedAt | string | 最后使用时间 |
| isCurrent | boolean | 是否为当前设备 |

---

### 2. 踢出指定设备

踢出指定设备，撤销该设备的 Refresh Token。

**接口地址**

```
DELETE /api/devices/:deviceId
```

**请求头**

```
Authorization: Bearer <access-token>
X-Device-Id: device-uuid
```

**路径参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| deviceId | string | 是 | 要踢出的设备 ID |

**成功响应**

```json
{
  "code": 0,
  "message": "设备已移除",
  "data": null,
  "timestamp": 1714348800000
}
```

**错误响应**

```json
{
  "code": 4002,
  "message": "不能踢出当前设备，请使用登出功能",
  "timestamp": 1714348800000
}
```

**注意事项**

- 不能踢出当前设备（通过 X-Device-Id 判断）
- 踢出后该设备的 Refresh Token 立即失效
- 该设备的 Access Token 仍然有效直到过期

---

### 3. 踢出所有其他设备

踢出除当前设备外的所有其他设备。

**接口地址**

```
DELETE /api/devices
```

**请求头**

```
Authorization: Bearer <access-token>
X-Device-Id: device-uuid
```

**请求参数**

无

**成功响应**

```json
{
  "code": 0,
  "message": "已移除 3 个设备",
  "data": {
    "removedCount": 3
  },
  "timestamp": 1714348800000
}
```

**说明**

- 保留当前设备（通过 X-Device-Id 判断）
- 撤销所有其他设备的 Refresh Token
- 返回被移除的设备数量

---

## 错误码说明

### 认证相关错误 (1000-1099)

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 1001 | 未授权 | 请先登录 |
| 1002 | 令牌无效 | Token 格式错误或已被撤销，请重新登录 |
| 1003 | 令牌过期 | 使用 Refresh Token 刷新或重新登录 |
| 1004 | 权限不足 | 当前用户没有执行此操作的权限 |
| 1005 | 用户不存在 | 用户账号不存在 |
| 1006 | 用户已被封禁 | 账号已被封禁，请联系管理员 |

### 验证码相关错误 (1100-1199)

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 1101 | 验证码无效 | 验证码不存在或已过期，请重新获取 |
| 1102 | 验证码已过期 | 验证码有效期 5 分钟，请重新获取 |
| 1103 | 验证码错误次数过多 | 错误次数超过 5 次，请重新获取验证码 |
| 1104 | 发送验证码过于频繁 | 60 秒内只能发送一次，请稍后再试 |

### 微信登录相关错误 (1200-1299)

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 1201 | 微信登录失败 | 微信服务异常，请稍后重试 |
| 1202 | 微信 code 无效 | Code 已过期或已使用，请重新调用 wx.login() |

### 设备管理相关错误 (4000-4099)

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 4001 | 设备不存在 | 设备 ID 不存在或已被移除 |
| 4002 | 无法踢出当前设备 | 不能踢出当前设备，请使用登出功能 |

---

## 最佳实践

### 1. Token 管理

**客户端存储**
```javascript
// 存储 Token
localStorage.setItem('accessToken', data.accessToken);
localStorage.setItem('refreshToken', data.refreshToken);
localStorage.setItem('userId', data.user.id);

// 读取 Token
const accessToken = localStorage.getItem('accessToken');
```

**自动刷新 Token**
```javascript
// 拦截器示例（axios）
axios.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      // Token 过期，尝试刷新
      const refreshToken = localStorage.getItem('refreshToken');
      const userId = localStorage.getItem('userId');
      
      try {
        const { data } = await axios.post('/api/auth/refresh', {
          refreshToken,
          userId
        });
        
        // 更新 Token
        localStorage.setItem('accessToken', data.data.accessToken);
        
        // 重试原请求
        error.config.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return axios.request(error.config);
      } catch (refreshError) {
        // 刷新失败，跳转登录页
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
```

### 2. 设备 ID 管理

**生成和持久化设备 ID**
```javascript
// 生成 UUID
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// 获取或生成设备 ID
function getDeviceId() {
  let deviceId = localStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = generateUUID();
    localStorage.setItem('deviceId', deviceId);
  }
  return deviceId;
}

// 在所有请求中添加设备 ID
axios.defaults.headers.common['X-Device-Id'] = getDeviceId();
axios.defaults.headers.common['X-Device-Type'] = 'web';
```

### 3. 安全建议

- ✅ 使用 HTTPS 传输
- ✅ Token 存储在 localStorage 或 sessionStorage
- ✅ 不要在 URL 中传递 Token
- ✅ 定期刷新 Token
- ✅ 登出时清除本地 Token
- ✅ 敏感操作需要二次验证
- ✅ 监控异常登录行为

---

## 常见问题

### Q1: Access Token 和 Refresh Token 的区别？

**Access Token**：
- 短期有效（15 分钟）
- 用于访问 API
- JWT 格式，包含用户信息
- 无法撤销（过期前一直有效）

**Refresh Token**：
- 长期有效（7 天）
- 用于刷新 Access Token
- UUID 格式，存储在 Redis
- 可以撤销（登出、踢出设备）

### Q2: 为什么需要设备 ID？

设备 ID 用于：
- 多设备登录管理
- 设备级别的 Token 管理
- 安全审计和异常检测
- 踢出特定设备

### Q3: Token 过期了怎么办？

1. 客户端收到 401 错误
2. 使用 Refresh Token 调用 `/api/auth/refresh`
3. 获取新的 Access Token
4. 重试原请求

如果 Refresh Token 也过期，需要重新登录。

### Q4: 如何实现"记住我"功能？

- 不勾选"记住我"：Token 存储在 sessionStorage（关闭浏览器后清除）
- 勾选"记住我"：Token 存储在 localStorage（持久化）

### Q5: 多设备登录有数量限制吗？

目前没有设备数量限制，但建议：
- 定期清理长时间未使用的设备
- 提供设备管理界面让用户自行管理
- 异常设备登录时发送通知

---

## 更新日志

### v1.0.0 (2024-05-06)

- ✅ 实现手机号 + 验证码登录
- ✅ 实现微信小程序登录
- ✅ 实现 JWT + Redis 会话管理
- ✅ 实现多设备登录管理
- ✅ 实现全局角色和项目角色权限控制
- ✅ 实现 Token 刷新机制
- ✅ 实现设备管理功能
