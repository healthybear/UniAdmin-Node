# Uni Admin Node

统一后台 API 服务 - 支持多项目接入的 Express + TypeScript 后台框架

## 特性

- ✅ **多项目架构** - 支持多个项目独立接入，数据完全隔离
- ✅ **TypeScript** - 完整的类型安全支持
- ✅ **认证鉴权** - JWT + Redis 会话管理，支持手机号和微信登录
- ✅ **多设备管理** - 支持多设备登录和设备管理
- ✅ **角色权限** - 全局角色和项目级角色权限控制
- ✅ **HTTPS 支持** - 支持 HTTP/HTTPS 双模式，灵活配置
- ✅ **RESTful API** - 标准的 RESTful 风格接口
- ✅ **统一响应格式** - 标准化的成功/错误响应
- ✅ **日志系统** - Winston 日志，支持文件分割和敏感信息脱敏
- ✅ **参数验证** - 基于 Zod 的类型安全验证
- ✅ **错误处理** - 全局错误处理和自定义业务错误
- ✅ **健康检查** - 服务和数据库健康状态监控
- ✅ **安全防护** - Helmet、CORS、请求体大小限制

## 技术栈

- **框架**: Express 5.x
- **语言**: TypeScript 6.x
- **数据库**: MongoDB (Mongoose 9.x)
- **缓存**: Redis (ioredis 5.x)
- **认证**: JWT (jsonwebtoken 9.x)
- **验证**: Zod 4.x
- **日志**: Winston 3.x
- **安全**: Helmet, CORS, Compression

## 项目结构

```
uni-admin-node/
├── src/
│   ├── app.ts                    # Express 应用配置
│   ├── server.ts                 # 服务器启动入口
│   ├── config/                   # 配置管理
│   │   ├── index.ts
│   │   ├── server.config.ts      # 服务器配置（HTTP/HTTPS）
│   │   ├── ssl.config.ts         # SSL 配置
│   │   ├── validation.ts
│   │   ├── default.ts
│   │   ├── development.ts
│   │   └── production.ts
│   ├── server/                   # 服务器模块
│   │   ├── index.ts              # 统一启动入口
│   │   ├── http.server.ts        # HTTP 服务器
│   │   └── https.server.ts       # HTTPS 服务器
│   ├── ssl/                      # SSL 证书存储
│   │   ├── local/                # 本地开发证书
│   │   ├── production/           # 生产环境证书
│   │   └── README.md             # 证书管理说明
│   ├── shared/                   # 共享层
│   │   ├── project/              # 项目注册机制 ⭐ NEW
│   │   │   ├── types.ts          # 项目配置类型定义
│   │   │   ├── ProjectRegistry.ts # 项目注册表
│   │   │   ├── ProjectLoader.ts  # 项目加载器
│   │   │   └── index.ts          # 模块导出
│   │   ├── middlewares/          # 中间件
│   │   ├── utils/                # 工具函数
│   │   ├── types/                # 类型定义
│   │   ├── constants/            # 常量
│   │   ├── errors/               # 错误类
│   │   └── database/             # 数据库管理
│   ├── projects/                 # 项目模块
│   │   ├── demo/                 # 示例项目
│   │   │   ├── project.config.ts # 项目配置 ⭐ NEW
│   │   │   ├── routes/
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   ├── models/
│   │   │   ├── types/
│   │   │   └── config/
│   │   └── waisik/               # Waisik 探店小程序
│   │       ├── project.config.ts # 项目配置 ⭐ NEW
│   │       ├── routes/
│   │       ├── controllers/
│   │       ├── services/
│   │       ├── models/
│   │       ├── types/
│   │       └── config/
│   └── routes/                   # 全局路由
├── scripts/                      # 工具脚本
│   ├── generate-cert.sh          # 生成自签名证书
│   ├── setup-mkcert.sh           # 安装配置 mkcert
│   └── start-ngrok.sh            # 启动 ngrok
├── docs/                         # 项目文档
│   ├── waisik-api.md            # Waisik API 文档
│   ├── https-configuration.md    # HTTPS 配置总览
│   ├── development-https-setup.md # 开发环境 HTTPS 配置
│   ├── ngrok-integration-guide.md # ngrok 集成指南
│   ├── production-deployment.md  # 生产环境部署
│   └── troubleshooting-https.md  # HTTPS 故障排查
├── logs/                         # 日志文件
├── dist/                         # 编译输出
└── package.json
```

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并配置：

```env
# 环境配置
NODE_ENV=development
PORT=3000

# MongoDB 连接地址
MONGODB_URI=mongodb://localhost:27017

# Redis 配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# JWT 配置
JWT_SECRET=your-super-secret-jwt-key-at-least-32-characters-long
JWT_ACCESS_TOKEN_EXPIRES_IN=15m
JWT_REFRESH_TOKEN_EXPIRES_IN=7d

# 短信服务配置（开发环境可使用 mock）
SMS_PROVIDER=mock
SMS_ACCESS_KEY_ID=
SMS_ACCESS_KEY_SECRET=
SMS_SIGN_NAME=
SMS_TEMPLATE_CODE=

# 微信小程序配置
WECHAT_APP_ID=
WECHAT_APP_SECRET=

# 日志配置
LOG_LEVEL=debug
```

**重要配置说明：**

- `JWT_SECRET`: 生产环境必须使用强随机字符串（至少 32 字符）
- `REDIS_HOST/PORT`: Redis 服务器地址和端口
- `SMS_PROVIDER`: 短信服务提供商（mock/aliyun/tencent），开发环境使用 mock
- `WECHAT_APP_ID/SECRET`: 微信小程序的 AppID 和 AppSecret

### 3. 启动开发服务器

```bash
# HTTP 模式（默认）
pnpm run dev

# HTTPS 模式（需要先生成证书）
pnpm run cert:generate  # 生成自签名证书
pnpm run dev:https      # 启动 HTTPS 服务器

# ngrok 模式（用于小程序真机测试）
pnpm run ngrok          # 在一个终端启动 ngrok
pnpm run dev:ngrok      # 在另一个终端启动服务器
```

### 4. 构建生产版本

```bash
pnpm run build
pnpm start
```

## 项目注册机制 ⭐

本项目采用**自动发现和注册**的项目管理机制，无需修改核心代码即可添加新项目。

### 核心特性

- ✅ **自动发现** - 自动扫描 `src/projects/` 目录下的所有项目
- ✅ **依赖管理** - 支持项目间依赖关系和拓扑排序
- ✅ **生命周期钩子** - 支持加载前后、卸载前后的自定义逻辑
- ✅ **错误隔离** - 单个项目失败不影响其他项目
- ✅ **健康检查** - 实时监控项目运行状态
- ✅ **热重载** - 支持项目的动态加载和卸载

### 添加新项目

只需 3 步即可添加新项目：

**1. 创建项目目录**

```bash
mkdir -p src/projects/my-project
```

**2. 创建项目配置文件 `src/projects/my-project/project.config.ts`**

```typescript
import { ProjectConfig } from '../../shared/project/types';
import { Router } from 'express';

const config: ProjectConfig = {
  // 基本信息
  projectName: 'my-project',
  displayName: '我的项目',
  description: '项目描述',
  version: '1.0.0',
  
  // 数据库配置
  database: {
    name: 'my_project_db',
    authSource: 'admin',
  },
  
  // 路由配置
  routes: {
    prefix: '/api/v1/my-project',
    factory: (connection) => {
      const router = Router();
      // 定义路由...
      return router;
    },
  },
  
  // 启用状态
  enabled: true,
  priority: 10, // 数字越大优先级越高
};

export default config;
```

**3. 重启服务器**

```bash
pnpm run dev
```

项目会自动被发现、注册并加载！

### 项目配置选项

完整的配置选项请参考：
- [项目注册机制架构文档](docs/project-registry-architecture.md)
- [项目注册机制迁移指南](docs/project-registry-migration-guide.md)

### 查看已加载项目

访问 `/projects` 端点查看所有已加载的项目信息：

```bash
curl http://localhost:3000/projects
```

响应示例：

```json
{
  "statistics": {
    "total": 2,
    "enabled": 2,
    "disabled": 0,
    "loaded": 2,
    "failed": 0
  },
  "projects": [
    {
      "name": "waisik",
      "displayName": "Waisik 探店小程序",
      "version": "1.0.0",
      "routePrefix": "/api/v1/waisik",
      "status": "loaded"
    },
    {
      "name": "demo",
      "displayName": "Demo 演示项目",
      "version": "1.0.0",
      "routePrefix": "/api/v1/demo",
      "status": "loaded"
    }
  ]
}
```

## HTTPS 配置

本项目支持 HTTP 和 HTTPS 双模式运行，满足不同场景需求。

### 快速开始

**场景 1：本地开发（HTTP）**
```bash
# 默认配置，无需额外设置
pnpm run dev
```

**场景 2：本地开发（HTTPS - 自签名证书）**
```bash
# 生成自签名证书
pnpm run cert:generate

# 在 .env 中启用 HTTPS
ENABLE_HTTPS=true

# 启动服务器
pnpm run dev:https
```

**场景 3：本地开发（HTTPS - mkcert）**
```bash
# 安装并配置 mkcert
pnpm run cert:setup-mkcert

# 在 .env 中启用 HTTPS
ENABLE_HTTPS=true

# 启动服务器
pnpm run dev:https
```

**场景 4：小程序真机测试（ngrok）**
```bash
# 终端 1：启动 ngrok
pnpm run ngrok

# 终端 2：启动服务器
pnpm run dev:ngrok

# 复制 ngrok 提供的 HTTPS URL，在小程序中配置
```

### 详细文档

- [HTTPS 配置总览](./docs/https-configuration.md) - 配置系统概述和快速开始
- [开发环境配置](./docs/development-https-setup.md) - 证书生成和本地 HTTPS 配置
- [ngrok 集成指南](./docs/ngrok-integration-guide.md) - 真机测试和内网穿透
- [生产环境部署](./docs/production-deployment.md) - Nginx + Let's Encrypt 配置
- [故障排查](./docs/troubleshooting-https.md) - 常见问题和解决方案

### NPM 脚本

```bash
# 证书管理
pnpm run cert:generate        # 生成自签名证书
pnpm run cert:setup-mkcert    # 安装配置 mkcert

# 开发服务器
pnpm run dev                  # HTTP 模式
pnpm run dev:https            # HTTPS 模式
pnpm run dev:ngrok            # ngrok 模式

# ngrok
pnpm run ngrok                # 启动 ngrok
```

## API 文档

### 认证接口

#### 发送验证码

```
POST /api/auth/send-code
Content-Type: application/json

{
  "phone": "13800138000"
}
```

#### 手机号登录

```
POST /api/auth/login/phone
Content-Type: application/json
X-Device-Id: device-uuid
X-Device-Type: ios

{
  "phone": "13800138000",
  "code": "123456",
  "projectName": "demo"
}
```

响应示例：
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

#### 微信小程序登录

```
POST /api/auth/login/wechat
Content-Type: application/json
X-Device-Id: device-uuid
X-Device-Type: wechat

{
  "code": "wx-login-code",
  "projectName": "demo"
}
```

#### 刷新 Token

```
POST /api/auth/refresh
Content-Type: application/json
X-Device-Id: device-uuid

{
  "refreshToken": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "507f1f77bcf86cd799439011"
}
```

#### 登出

```
POST /api/auth/logout
Authorization: Bearer <access-token>
X-Device-Id: device-uuid
```

#### 获取当前用户信息

```
GET /api/auth/me?projectName=demo
Authorization: Bearer <access-token>
```

### 设备管理接口

#### 获取登录设备列表

```
GET /api/devices
Authorization: Bearer <access-token>
X-Device-Id: device-uuid
```

响应示例：
```json
{
  "code": 0,
  "message": "获取设备列表成功",
  "data": {
    "devices": [
      {
        "deviceId": "device-uuid-1",
        "platform": "ios",
        "deviceName": "iPhone 13",
        "createdAt": "2024-05-01T10:00:00.000Z",
        "lastUsedAt": "2024-05-06T08:30:00.000Z",
        "isCurrent": true
      }
    ],
    "total": 1
  },
  "timestamp": 1714348800000
}
```

#### 踢出指定设备

```
DELETE /api/devices/:deviceId
Authorization: Bearer <access-token>
X-Device-Id: device-uuid
```

#### 踢出所有其他设备

```
DELETE /api/devices
Authorization: Bearer <access-token>
X-Device-Id: device-uuid
```

### 健康检查

```
GET /health
```

响应示例：
```json
{
  "code": 0,
  "message": "成功",
  "data": {
    "status": "ok",
    "timestamp": 1714348800000,
    "uptime": 3600,
    "database": {
      "demo": true
    }
  },
  "timestamp": 1714348800000
}
```

### Demo 项目 - 用户管理

#### 创建用户

```
POST /api/v1/demo/users
Content-Type: application/json

{
  "name": "张三",
  "email": "zhangsan@example.com",
  "age": 25
}
```

#### 获取用户列表

```
GET /api/v1/demo/users?page=1&limit=10&name=张三
```

#### 获取单个用户

```
GET /api/v1/demo/users/:id
```

#### 更新用户

```
PUT /api/v1/demo/users/:id
Content-Type: application/json

{
  "name": "李四",
  "age": 26
}
```

#### 删除用户

```
DELETE /api/v1/demo/users/:id
```

## 已接入项目

### Waisik 探店小程序

Waisik 是一个探店小程序后台系统，提供店铺管理、探店笔记、收藏点赞等功能。

**API 前缀**: `/api/v1/waisik`

**主要功能**:
- 店铺管理（CRUD、地理位置搜索）
- 探店笔记发布和查询
- 分类管理
- 收藏和点赞功能
- 用户信息和统计
- 图片上传

**详细文档**: [Waisik API 文档](./docs/waisik-api.md)

## 响应格式

### 成功响应

```json
{
  "code": 0,
  "message": "成功",
  "data": { ... },
  "timestamp": 1714348800000
}
```

### 分页响应

```json
{
  "code": 0,
  "message": "成功",
  "data": [...],
  "pagination": {
    "page": 1,
    "pageSize": 10,
    "total": 100,
    "totalPages": 10
  },
  "timestamp": 1714348800000
}
```

### 错误响应

```json
{
  "code": 1002,
  "message": "用户名已存在",
  "details": { ... },
  "timestamp": 1714348800000
}
```

## 错误码

- `0` - 成功
- `1` - 未知错误
- `2` - 参数验证失败
- `1000-1099` - 认证相关错误
  - `1001` - 未授权
  - `1002` - 令牌无效
  - `1003` - 令牌过期
  - `1004` - 权限不足
  - `1005` - 用户不存在
  - `1006` - 用户已被封禁
- `1100-1199` - 验证码相关错误
  - `1101` - 验证码无效
  - `1102` - 验证码已过期
  - `1103` - 验证码错误次数过多
  - `1104` - 发送验证码过于频繁
- `1200-1299` - 微信登录相关错误
  - `1201` - 微信登录失败
  - `1202` - 微信 code 无效
- `1000-1999` - 用户相关错误
- `2000-2999` - 订单相关错误
- `3000-3999` - 商品相关错误
- `4000-4099` - 设备管理相关错误
  - `4001` - 设备不存在
  - `4002` - 无法踢出当前设备
- `5000-5999` - 请求相关错误

## 新项目接入指南

### 1. 创建项目目录

在 `src/projects/` 下创建新项目目录，参考 `demo` 项目结构：

```
src/projects/your-project/
├── routes/
├── controllers/
├── services/
├── models/
├── types/
├── validators/
├── constants/
└── config/
```

### 2. 配置项目信息

创建 `config/index.ts`：

```typescript
export const yourProjectConfig = {
  projectName: 'your-project',
  database: {
    name: 'your_project_db',
  },
  routes: {
    prefix: '/api/v1/your-project',
  },
};
```

### 3. 注册路由

在 `src/routes/index.ts` 中注册项目路由：

```typescript
import yourProjectRoutes from '../projects/your-project/routes';
import { yourProjectConfig } from '../projects/your-project/config';

router.use(yourProjectConfig.routes.prefix, yourProjectRoutes);
```

### 4. 初始化数据库连接

在 `src/server.ts` 中添加数据库连接：

```typescript
const yourProjectDbUri = `${config.database.uri}/${yourProjectConfig.database.name}`;
await databaseManager.connect(yourProjectConfig.projectName, {
  uri: yourProjectDbUri,
});
```

## 开发规范

### 路由规范

遵循 RESTful 风格：

- `GET /resource` - 获取列表
- `GET /resource/:id` - 获取单个
- `POST /resource` - 创建
- `PUT /resource/:id` - 全量更新
- `PATCH /resource/:id` - 部分更新
- `DELETE /resource/:id` - 删除

### 代码规范

- 使用 TypeScript 严格模式
- 所有异步函数使用 `asyncHandler` 包装
- 使用 Zod 进行参数验证
- 错误使用 `BusinessError` 抛出
- 响应使用 `successResponse` 返回

### 认证中间件使用

在需要认证的路由中使用认证中间件：

```typescript
import { authenticate, requireRole, requireProjectRole } from '../shared/auth/middlewares';

// 需要登录
router.get('/profile', authenticate, getProfile);

// 需要特定全局角色
router.delete('/users/:id', authenticate, requireRole('admin'), deleteUser);

// 需要特定项目角色
router.post('/projects/:projectId/posts', 
  authenticate, 
  requireProjectRole('projectId', ['admin', 'editor']), 
  createPost
);

// 可选认证（登录和未登录都可访问）
router.get('/posts', optionalAuthenticate, getPosts);
```

**可用的认证中间件：**

- `authenticate` - 必须登录，验证 JWT token
- `optionalAuthenticate` - 可选登录，有 token 则验证
- `requireRole(...roles)` - 检查全局角色
- `requireProjectRole(projectId, roles)` - 检查项目角色
- `requireSuperAdmin` - 仅超级管理员
- `requireAdmin` - 管理员或超级管理员
- `extractDeviceInfo` - 提取设备信息（登录接口需要）

## License

MIT
