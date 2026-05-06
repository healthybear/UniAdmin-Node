# 认证鉴权系统设计文档

## 架构设计

### 认证流程

#### 手机号验证码登录流程
```
用户端                    后端                     Redis              数据库
  |                        |                        |                  |
  |--1. 发送验证码-------->|                        |                  |
  |    POST /auth/sms/send |                        |                  |
  |                        |--2. 生成6位验证码----->|                  |
  |                        |   SET sms:{phone}      |                  |
  |                        |   EX 300               |                  |
  |                        |--3. 调用短信服务------>|                  |
  |<--4. 发送成功----------|                        |                  |
  |                        |                        |                  |
  |--5. 登录-------------->|                        |                  |
  |    POST /auth/login    |                        |                  |
  |    {phone, code}       |                        |                  |
  |                        |--6. 验证验证码-------->|                  |
  |                        |   GET sms:{phone}      |                  |
  |                        |<--7. 返回验证码--------|                  |
  |                        |--8. 查找/创建用户--------------------->|
  |                        |<--9. 返回用户信息--------------------|
  |                        |--10. 生成 Access Token |                  |
  |                        |--11. 生成 Refresh Token->                 |
  |                        |    SET refresh:{userId}:{deviceId}       |
  |                        |    EX 604800           |                  |
  |<--12. 返回 tokens------|                        |                  |
  |    {accessToken,       |                        |                  |
  |     refreshToken}      |                        |                  |
```

#### 微信小程序登录流程
```
小程序端                  后端                     微信服务器         数据库
  |                        |                        |                  |
  |--1. wx.login()-------->|                        |                  |
  |<--2. 返回 code---------|                        |                  |
  |                        |                        |                  |
  |--3. 登录-------------->|                        |                  |
  |    POST /auth/wechat   |                        |                  |
  |    {code, deviceInfo}  |                        |                  |
  |                        |--4. code2Session------>|                  |
  |                        |<--5. openid, session_key                  |
  |                        |--6. 查找/创建用户--------------------->|
  |                        |   findOne({wechatOpenId})               |
  |                        |<--7. 返回用户信息--------------------|
  |                        |--8. 生成 tokens------->|                  |
  |<--9. 返回 tokens-------|                        |                  |
```

#### Token 刷新流程
```
客户端                    后端                     Redis
  |                        |                        |
  |--1. 刷新 token-------->|                        |
  |    POST /auth/refresh  |                        |
  |    {refreshToken}      |                        |
  |                        |--2. 验证 refresh token->
  |                        |   GET refresh:{userId}:{deviceId}
  |                        |<--3. 返回 token 信息---|
  |                        |--4. 生成新 Access Token|
  |                        |--5. 更新 lastUsedAt--->|
  |<--6. 返回新 token------|                        |
```

### 权限模型

#### 角色层级
```
全局角色（globalRole）
├─ super_admin（超级管理员）
│   └─ 可管理所有项目、所有用户、系统配置
├─ admin（管理员）
│   └─ 可管理分配的项目、普通用户
└─ user（普通用户）
    └─ 只能访问授权的项目资源

项目角色（projectRoles）
├─ {projectName}: "admin"
│   └─ 该项目的管理员权限
├─ {projectName}: "editor"
│   └─ 该项目的编辑权限
└─ {projectName}: "viewer"
    └─ 该项目的查看权限
```

#### 权限检查逻辑
```typescript
// 1. authenticateToken: 验证 JWT，解析用户信息到 req.user
// 2. requireAuth: 确保 req.user 存在（已登录）
// 3. requireRole: 检查 req.user.globalRole 是否满足要求
// 4. requireProjectRole: 检查 req.user.projectRoles[projectName] 是否满足要求

// 示例：保护 Demo 项目的用户删除接口
router.delete(
  '/users/:id',
  authenticateToken,
  requireAuth,
  requireProjectRole('demo', ['admin']),
  userController.deleteUser
);
```

### 数据存储设计

#### MongoDB - User 模型
```typescript
{
  _id: ObjectId,
  phone?: string,                    // 手机号（唯一索引）
  nickname: string,                  // 昵称
  avatar?: string,                   // 头像 URL
  wechatOpenId?: string,             // 微信 openid（唯一索引）
  wechatUnionId?: string,            // 微信 unionid
  globalRole: 'user' | 'admin' | 'super_admin',
  projectRoles: {                    // 项目角色映射
    [projectName: string]: string    // 如 { demo: 'admin', shop: 'viewer' }
  },
  status: 'active' | 'banned' | 'deleted',
  createdAt: Date,
  updatedAt: Date,
  lastLoginAt?: Date
}

// 索引
- phone: unique, sparse
- wechatOpenId: unique, sparse
- status: 1
```

#### Redis - 数据结构
```
1. 短信验证码
   Key: sms:{phone}
   Value: {code}
   TTL: 300 秒（5 分钟）

2. Refresh Token
   Key: refresh:{userId}:{deviceId}
   Value: JSON {
     token: string,
     deviceInfo: {
       platform: string,
       deviceName: string,
       appVersion: string
     },
     createdAt: number,
     lastUsedAt: number
   }
   TTL: 604800 秒（7 天）

3. 验证码发送限制
   Key: sms:limit:{phone}
   Value: {count}
   TTL: 3600 秒（1 小时）
```

## 技术选型

### 核心依赖
- **ioredis**: Redis 客户端，支持集群、哨兵、连接池
- **jsonwebtoken**: JWT 生成和验证
- **bcrypt**: 密码加密（预留，当前不使用密码登录）

### 配置项
```typescript
// config/default.ts
export default {
  redis: {
    host: 'localhost',
    port: 6379,
    password: '',
    db: 0,
    keyPrefix: 'uni-admin:',
    retryStrategy: (times: number) => Math.min(times * 50, 2000)
  },
  auth: {
    jwt: {
      secret: '',  // 必须通过环境变量设置
      accessTokenExpiry: '15m',
      refreshTokenExpiry: '7d'
    },
    sms: {
      provider: 'aliyun',  // 或 'tencent'
      accessKeyId: '',
      accessKeySecret: '',
      signName: '',
      templateCode: '',
      codeLength: 6,
      codeExpiry: 300,
      sendLimit: 5,
      sendInterval: 60
    },
    wechat: {
      appId: '',
      appSecret: ''
    }
  }
}
```

## API 设计

### 认证路由

#### POST /api/auth/sms/send
发送短信验证码

**请求体**
```json
{
  "phone": "13800138000"
}
```

**响应**
```json
{
  "success": true,
  "message": "验证码已发送",
  "data": {
    "expiresIn": 300
  }
}
```

**错误码**
- 4001: 手机号格式错误
- 4002: 发送过于频繁
- 4003: 超过发送次数限制

#### POST /api/auth/login
手机号验证码登录

**请求体**
```json
{
  "phone": "13800138000",
  "code": "123456",
  "deviceInfo": {
    "platform": "ios",
    "deviceName": "iPhone 13",
    "appVersion": "1.0.0"
  }
}
```

**响应**
```json
{
  "success": true,
  "message": "登录成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000",
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "phone": "138****8000",
      "nickname": "用户_8000",
      "avatar": null,
      "globalRole": "user",
      "projectRoles": {}
    }
  }
}
```

**错误码**
- 4004: 验证码错误或已过期
- 4005: 账号已被封禁

#### POST /api/auth/wechat
微信小程序登录

**请求体**
```json
{
  "code": "081xYz000...",
  "deviceInfo": {
    "platform": "wechat-miniprogram",
    "deviceName": "微信小程序",
    "appVersion": "1.0.0"
  }
}
```

**响应**（同手机号登录）

**错误码**
- 4006: 微信登录失败
- 4007: code 无效或已过期

#### POST /api/auth/refresh
刷新 Access Token

**请求体**
```json
{
  "refreshToken": "550e8400-e29b-41d4-a716-446655440000"
}
```

**响应**
```json
{
  "success": true,
  "message": "Token 刷新成功",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**错误码**
- 4008: Refresh Token 无效或已过期

#### POST /api/auth/logout
登出（删除 Refresh Token）

**请求头**
```
Authorization: Bearer {accessToken}
```

**请求体**
```json
{
  "deviceId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**响应**
```json
{
  "success": true,
  "message": "登出成功"
}
```

#### GET /api/auth/devices
获取当前用户的所有登录设备

**请求头**
```
Authorization: Bearer {accessToken}
```

**响应**
```json
{
  "success": true,
  "data": {
    "devices": [
      {
        "deviceId": "550e8400-e29b-41d4-a716-446655440000",
        "platform": "ios",
        "deviceName": "iPhone 13",
        "appVersion": "1.0.0",
        "createdAt": 1640000000000,
        "lastUsedAt": 1640001000000,
        "isCurrent": true
      }
    ]
  }
}
```

#### DELETE /api/auth/devices/:deviceId
踢出指定设备

**请求头**
```
Authorization: Bearer {accessToken}
```

**响应**
```json
{
  "success": true,
  "message": "设备已移除"
}
```

## 安全设计

### Token 安全
- JWT Secret 使用强随机字符串（≥32 字节）
- Access Token 短期有效（15 分钟）
- Refresh Token 存储在 Redis，可随时撤销
- Token payload 不包含敏感信息
- 使用 HTTPS 传输 token

### 验证码安全
- 6 位数字验证码，5 分钟有效
- 每小时最多发送 5 次
- 两次发送间隔至少 60 秒
- 验证失败 5 次后锁定 1 小时
- 验证成功后立即删除验证码

### 密码安全（预留）
- bcrypt 加密，salt rounds = 10
- 密码长度 8-32 位
- 必须包含字母和数字
- 登录失败 5 次锁定账号

### 日志记录
- 记录所有登录尝试（成功/失败）
- 记录 token 刷新操作
- 记录设备管理操作
- 敏感信息脱敏（手机号、token）

## 错误码设计

### 认证相关错误码（4000-4099）
```typescript
export const AUTH_ERROR_CODES = {
  // 手机号相关
  INVALID_PHONE: { code: 4001, message: '手机号格式错误' },
  SMS_SEND_TOO_FREQUENT: { code: 4002, message: '发送过于频繁，请稍后再试' },
  SMS_SEND_LIMIT_EXCEEDED: { code: 4003, message: '超过发送次数限制' },
  
  // 验证码相关
  INVALID_CODE: { code: 4004, message: '验证码错误或已过期' },
  
  // 账号相关
  ACCOUNT_BANNED: { code: 4005, message: '账号已被封禁' },
  
  // 微信登录相关
  WECHAT_LOGIN_FAILED: { code: 4006, message: '微信登录失败' },
  WECHAT_CODE_INVALID: { code: 4007, message: 'code 无效或已过期' },
  
  // Token 相关
  REFRESH_TOKEN_INVALID: { code: 4008, message: 'Refresh Token 无效或已过期' },
  ACCESS_TOKEN_INVALID: { code: 4009, message: 'Access Token 无效' },
  ACCESS_TOKEN_EXPIRED: { code: 4010, message: 'Access Token 已过期' },
  
  // 权限相关
  UNAUTHORIZED: { code: 4011, message: '未登录或登录已过期' },
  FORBIDDEN: { code: 4012, message: '权限不足' },
  INSUFFICIENT_ROLE: { code: 4013, message: '角色权限不足' },
  INSUFFICIENT_PROJECT_ROLE: { code: 4014, message: '项目权限不足' }
};
```

## 目录结构

```
src/
├─ shared/
│   ├─ redis/
│   │   ├─ RedisManager.ts          # Redis 连接管理类
│   │   └─ index.ts
│   ├─ auth/
│   │   ├─ types/
│   │   │   ├─ auth.types.ts        # 认证类型定义
│   │   │   └─ token.types.ts       # Token 类型定义
│   │   ├─ services/
│   │   │   ├─ jwt.service.ts       # JWT 服务
│   │   │   ├─ sms.service.ts       # 短信服务
│   │   │   └─ wechat.service.ts    # 微信服务
│   │   ├─ middlewares/
│   │   │   ├─ authenticate.ts      # 认证中间件
│   │   │   ├─ requireAuth.ts       # 登录检查中间件
│   │   │   └─ requireRole.ts       # 权限检查中间件
│   │   └─ utils/
│   │       ├─ token.util.ts        # Token 工具函数
│   │       └─ password.util.ts     # 密码工具函数（预留）
│   ├─ models/
│   │   └─ User.ts                  # 共享用户模型
│   └─ constants/
│       └─ errorCodes.ts            # 添加认证错误码
├─ routes/
│   └─ auth.routes.ts               # 认证路由
└─ config/
    ├─ validation.ts                # 添加 Redis 和认证配置验证
    └─ default.ts                   # 添加 Redis 和认证配置
```

## 实施计划

### 阶段 1：基础设施（2-3 小时）
1. 安装依赖（ioredis, jsonwebtoken, bcrypt, @types/*）
2. 实现 RedisManager 类
3. 添加 Redis 配置和验证
4. 在 server.ts 中初始化 Redis 连接

### 阶段 2：用户模型和 JWT（1-2 小时）
5. 创建共享 User 模型
6. 实现 JWT 服务（生成、验证、解析）
7. 实现认证中间件（authenticateToken, requireAuth, requireRole）

### 阶段 3：手机号登录（2-3 小时）
8. 实现短信服务（发送验证码、验证）
9. 创建认证路由（发送验证码、登录）
10. 实现 Token 刷新接口
11. 实现登出接口

### 阶段 4：微信登录（1-2 小时）
12. 实现微信服务（code2Session）
13. 创建微信登录接口
14. 处理 openid 绑定逻辑

### 阶段 5：设备管理（1-2 小时）
15. 实现设备列表查询
16. 实现设备踢出功能
17. 优化 Redis 数据结构

### 阶段 6：测试和文档（1 小时）
18. 更新 Demo 项目，添加认证保护
19. 测试所有认证流程
20. 更新 README 文档
