# Uni Admin Node - 项目概览

## 项目简介

统一后台 API 服务，基于 Express + TypeScript 构建的多项目接入框架。支持多个独立项目共享同一套基础设施，同时保持数据完全隔离。

**适用场景：**
- 多个小程序/移动端应用需要独立后台服务
- 需要统一的技术栈和开发规范
- 希望共享基础设施（日志、错误处理、中间件等）
- 要求项目间数据完全隔离（独立数据库）

## 技术栈

### 核心框架
- **Express** `5.2.1` - Web 应用框架
- **TypeScript** `6.0.3` - 类型安全的 JavaScript 超集
- **Node.js** - 运行时环境（推荐 v18+）

### 数据库
- **MongoDB** - NoSQL 数据库
- **Mongoose** `9.6.0` - MongoDB ODM，提供数据建模和验证

### 验证与安全
- **Zod** `4.3.6` - TypeScript-first 的 schema 验证库
- **Helmet** `8.1.0` - 设置安全相关的 HTTP 头
- **CORS** `2.8.6` - 跨域资源共享中间件
- **Compression** `1.8.1` - 响应压缩中间件

### 日志系统
- **Winston** `3.19.0` - 日志记录库
- **winston-daily-rotate-file** `5.0.0` - 日志文件按日期轮转

### 开发工具
- **nodemon** `3.1.14` - 开发时自动重启
- **tsx** `4.21.0` - TypeScript 执行器
- **pnpm** - 包管理器（推荐）

## 仓库结构

```
uni-admin-node/
├── .claude/                      # Claude Code 配置和技能库
│   ├── settings.json             # Claude 设置
│   ├── commands/                 # 自定义命令
│   └── skills/                   # 技能库
├── openspec/                     # OpenSpec 规范文档
│   ├── config.yaml               # OpenSpec 配置
│   ├── specs/                    # 能力规范
│   │   ├── config-management/
│   │   ├── database-isolation/
│   │   ├── error-handling/
│   │   ├── express-app-setup/
│   │   ├── health-check/
│   │   ├── logging-system/
│   │   ├── project-module/
│   │   ├── shared-utilities/
│   │   └── unified-response/
│   └── changes/                  # 变更记录
│       └── archive/              # 已归档的变更
├── src/                          # 源代码
│   ├── app.ts                    # Express 应用配置
│   ├── server.ts                 # 服务器启动入口
│   ├── config/                   # 配置管理
│   │   ├── index.ts              # 配置加载器
│   │   ├── validation.ts         # 环境变量验证 (Zod)
│   │   ├── default.ts            # 默认配置
│   │   ├── development.ts        # 开发环境配置
│   │   └── production.ts         # 生产环境配置
│   ├── shared/                   # 共享层（所有项目共用）
│   │   ├── constants/            # 常量定义
│   │   │   ├── errorCodes.ts    # 业务错误码
│   │   │   └── httpStatus.ts    # HTTP 状态码
│   │   ├── database/             # 数据库管理
│   │   │   ├── DatabaseManager.ts  # 多项目数据库连接管理
│   │   │   └── index.ts
│   │   ├── errors/               # 错误类
│   │   │   └── BusinessError.ts  # 业务错误类
│   │   ├── middlewares/          # 中间件
│   │   │   ├── errorHandler.ts  # 全局错误处理
│   │   │   ├── notFound.ts      # 404 处理
│   │   │   └── requestLogger.ts # 请求日志
│   │   ├── types/                # 类型定义
│   │   │   ├── common.ts         # 通用类型
│   │   │   ├── error.ts          # 错误类型
│   │   │   └── response.ts       # 响应类型
│   │   └── utils/                # 工具函数
│   │       ├── asyncHandler.ts   # 异步错误处理包装器
│   │       ├── logger.ts         # Winston 日志配置
│   │       ├── response.ts       # 响应格式化工具
│   │       └── validator.ts      # 请求验证工具
│   ├── projects/                 # 项目模块（每个项目独立目录）
│   │   └── demo/                 # 示例项目
│   │       ├── config/           # 项目配置
│   │       │   └── index.ts
│   │       ├── controllers/      # 控制器层
│   │       │   └── user.controller.ts
│   │       ├── models/           # 数据模型
│   │       │   └── User.ts
│   │       ├── routes/           # 路由定义
│   │       │   ├── index.ts
│   │       │   └── user.routes.ts
│   │       ├── services/         # 业务逻辑层
│   │       │   └── user.service.ts
│   │       └── types/            # 项目类型定义
│   │           └── user.types.ts
│   └── routes/                   # 全局路由
│       ├── index.ts              # 路由聚合
│       └── health.routes.ts      # 健康检查路由
├── logs/                         # 日志文件目录
│   ├── application-%DATE%.log    # 应用日志（按日期轮转）
│   └── error-%DATE%.log          # 错误日志（按日期轮转）
├── dist/                         # TypeScript 编译输出
├── .env                          # 环境变量（不提交到 Git）
├── .env.example                  # 环境变量模板
├── .gitignore                    # Git 忽略规则
├── nodemon.json                  # Nodemon 配置
├── package.json                  # 项目依赖和脚本
├── pnpm-lock.yaml                # pnpm 锁定文件
├── tsconfig.json                 # TypeScript 配置
├── skills-lock.json              # 技能库锁定文件
└── README.md                     # 项目说明文档
```

## 架构约定

### 1. 三层架构

项目采用经典的三层架构模式：

```
Controller (控制器层)
    ↓
Service (业务逻辑层)
    ↓
Model (数据访问层)
```

**职责划分：**
- **Controller**: 处理 HTTP 请求/响应，参数验证，调用 Service
- **Service**: 业务逻辑处理，事务管理，调用 Model
- **Model**: 数据模型定义，数据库操作

### 2. 多项目隔离

**强隔离原则：**
- 每个项目拥有独立的 MongoDB 数据库
- 项目间不共享数据模型和业务逻辑
- 通过 `DatabaseManager` 管理多个数据库连接

**项目模块结构：**
```
src/projects/{project-name}/
├── config/          # 项目配置（数据库名、路由前缀等）
├── controllers/     # 控制器
├── services/        # 业务逻辑
├── models/          # 数据模型
├── routes/          # 路由定义
└── types/           # 类型定义
```

### 3. 统一响应格式

**成功响应：**
```typescript
{
  code: 0,
  message: "success",
  data: { ... },
  timestamp: 1234567890
}
```

**分页响应：**
```typescript
{
  code: 0,
  message: "success",
  data: {
    list: [...],
    pagination: {
      page: 1,
      pageSize: 10,
      total: 100,
      totalPages: 10
    }
  },
  timestamp: 1234567890
}
```

**错误响应：**
```typescript
{
  code: 1001,
  message: "用户不存在",
  error: "User not found",
  details: { ... },
  timestamp: 1234567890
}
```

### 4. 错误码体系

**错误码范围分配：**
- `0` - 成功
- `1000-1999` - 用户相关错误
- `2000-2999` - 订单相关错误
- `3000-3999` - 商品相关错误
- `4000-4999` - 支付相关错误
- `5000-5999` - 系统错误
- `9000-9999` - 通用错误

**使用方式：**
```typescript
import { BusinessError } from '@/shared/errors/BusinessError';
import { ERROR_CODES } from '@/shared/constants/errorCodes';

throw new BusinessError({
  code: ERROR_CODES.USER.NOT_FOUND,
  message: '用户不存在'
});
```

### 5. 日志规范

**日志级别：**
- `error` - 错误信息（记录到 error.log）
- `warn` - 警告信息
- `info` - 一般信息
- `debug` - 调试信息（仅开发环境）

**日志配置：**
- 按日期轮转（每天一个文件）
- 单文件最大 20MB
- 保留最近 30 天
- 敏感信息自动脱敏（密码、token 等）

**使用方式：**
```typescript
import logger from '@/shared/utils/logger';

logger.info('用户登录成功', { userId: '123' });
logger.error('数据库连接失败', { error: err.message });
```

### 6. 配置管理

**环境配置优先级：**
```
环境变量 > 环境配置文件 > 默认配置
```

**配置文件：**
- `config/default.ts` - 默认配置（所有环境共用）
- `config/development.ts` - 开发环境配置
- `config/production.ts` - 生产环境配置
- `config/validation.ts` - 环境变量验证规则（Zod）

**环境变量：**
```env
NODE_ENV=development        # 环境：development | production
PORT=3000                   # 服务端口
MONGODB_URI=mongodb://...   # MongoDB 连接字符串
LOG_LEVEL=debug             # 日志级别
```

### 7. 路由规范

**RESTful 风格：**
```
GET    /api/v1/{project}/users          # 获取用户列表
GET    /api/v1/{project}/users/:id      # 获取单个用户
POST   /api/v1/{project}/users          # 创建用户
PUT    /api/v1/{project}/users/:id      # 更新用户
DELETE /api/v1/{project}/users/:id      # 删除用户
```

**路由注册：**
```typescript
// src/projects/demo/routes/index.ts
import { Router } from 'express';
import userRoutes from './user.routes';

const router = Router();
router.use('/users', userRoutes);

export default router;
```

## 代码规范

### 1. TypeScript 规范

**严格模式：**
- 启用 `strict` 模式
- 禁止隐式 `any` 类型
- 禁止未使用的变量和参数
- 要求显式返回类型（函数）

**命名约定：**
- 文件名：`kebab-case`（如 `user.controller.ts`）
- 类名：`PascalCase`（如 `UserService`）
- 接口名：`PascalCase`（如 `ApiResponse`）
- 变量/函数：`camelCase`（如 `getUserById`）
- 常量：`UPPER_SNAKE_CASE`（如 `ERROR_CODES`）
- 类型别名：`PascalCase`（如 `UserId`）

**类型定义：**
```typescript
// ✅ 推荐：显式类型注解
function getUser(id: string): Promise<User> {
  return userService.findById(id);
}

// ❌ 避免：隐式 any
function getUser(id) {
  return userService.findById(id);
}
```

### 2. 异步处理

**使用 asyncHandler 包装异步路由：**
```typescript
import { asyncHandler } from '@/shared/utils/asyncHandler';

router.get('/users/:id', asyncHandler(async (req, res) => {
  const user = await userService.findById(req.params.id);
  res.json(successResponse(user));
}));
```

**错误处理：**
```typescript
// ✅ 推荐：抛出 BusinessError
if (!user) {
  throw new BusinessError({
    code: ERROR_CODES.USER.NOT_FOUND,
    message: '用户不存在'
  });
}

// ❌ 避免：直接返回错误响应
if (!user) {
  return res.status(404).json({ error: 'User not found' });
}
```

### 3. 参数验证

**使用 Zod 定义 schema：**
```typescript
import { z } from 'zod';

export const CreateUserSchema = z.object({
  username: z.string().min(3).max(20),
  email: z.string().email(),
  password: z.string().min(6)
});

export type CreateUserDto = z.infer<typeof CreateUserSchema>;
```

**在 Controller 中验证：**
```typescript
import { validateRequest } from '@/shared/utils/validator';

router.post('/users', asyncHandler(async (req, res) => {
  const data = validateRequest(CreateUserSchema, req.body);
  const user = await userService.create(data);
  res.json(successResponse(user));
}));
```

### 4. 数据库操作

**Model 定义：**
```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
}, {
  timestamps: true
});

export const User = mongoose.model<IUser>('User', UserSchema);
```

**Service 层操作：**
```typescript
export class UserService {
  async findById(id: string): Promise<IUser> {
    const user = await User.findById(id);
    if (!user) {
      throw new BusinessError({
        code: ERROR_CODES.USER.NOT_FOUND,
        message: '用户不存在'
      });
    }
    return user;
  }
}
```

### 5. 导入路径

**使用相对路径：**
```typescript
// ✅ 推荐：相对路径
import { BusinessError } from '../../../shared/errors/BusinessError';
import { UserService } from '../services/user.service';

// ❌ 避免：绝对路径别名（未配置）
import { BusinessError } from '@/shared/errors/BusinessError';
```

### 6. 注释规范

**函数注释：**
```typescript
/**
 * 根据 ID 获取用户信息
 * @param id 用户 ID
 * @returns 用户对象
 * @throws {BusinessError} 用户不存在时抛出
 */
async findById(id: string): Promise<IUser> {
  // ...
}
```

**复杂逻辑注释：**
```typescript
// 检查用户是否有权限访问该资源
// 1. 验证用户身份
// 2. 检查资源所有权
// 3. 验证操作权限
if (!hasPermission(user, resource, action)) {
  throw new BusinessError({
    code: ERROR_CODES.PERMISSION_DENIED,
    message: '无权限访问'
  });
}
```

## 开发工作流

### 1. 添加新项目

```bash
# 1. 创建项目目录结构
mkdir -p src/projects/{project-name}/{config,controllers,services,models,routes,types}

# 2. 创建项目配置
# src/projects/{project-name}/config/index.ts
export default {
  name: 'project-name',
  database: 'project_name_db',
  routePrefix: '/api/v1/project-name'
};

# 3. 在 src/app.ts 中注册项目路由
import projectRoutes from './projects/project-name/routes';
app.use('/api/v1/project-name', projectRoutes);

# 4. 初始化数据库连接
await databaseManager.connect('project-name', config.database.uri);
```

### 2. 开发新功能

```bash
# 1. 定义类型和验证 schema (types/)
# 2. 创建数据模型 (models/)
# 3. 实现业务逻辑 (services/)
# 4. 编写控制器 (controllers/)
# 5. 注册路由 (routes/)
# 6. 测试接口
```

### 3. 本地开发

```bash
# 启动开发服务器（自动重启）
pnpm run dev

# 构建项目
pnpm run build

# 运行生产版本
pnpm start
```

### 4. 代码提交

```bash
# 提交格式：<type>: <description>
# type: feat | fix | docs | style | refactor | test | chore

git add .
git commit -m "feat: 添加用户管理模块"
git push
```

## 部署指南

### 1. 环境准备

**系统要求：**
- Node.js >= 18.0.0
- MongoDB >= 5.0
- pnpm >= 8.0.0

**安装依赖：**
```bash
pnpm install --prod
```

### 2. 环境配置

**生产环境变量：**
```env
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb://user:pass@host:27017
LOG_LEVEL=info
```

### 3. 构建和启动

```bash
# 构建
pnpm run build

# 启动服务
pnpm start

# 使用 PM2 管理进程（推荐）
pm2 start dist/server.js --name uni-admin-node
pm2 save
pm2 startup
```

### 4. 健康检查

```bash
# 检查服务状态
curl http://localhost:3000/health

# 预期响应
{
  "code": 0,
  "message": "success",
  "data": {
    "status": "healthy",
    "timestamp": 1234567890,
    "uptime": 3600,
    "databases": {
      "demo": "connected"
    }
  },
  "timestamp": 1234567890
}
```

## 性能优化

### 1. 数据库优化

- 为常用查询字段添加索引
- 使用连接池管理数据库连接
- 避免 N+1 查询问题
- 使用 `lean()` 返回普通对象而非 Mongoose 文档

### 2. 响应优化

- 启用 Gzip 压缩（已配置 compression 中间件）
- 限制响应体大小（已配置 100kb 限制）
- 使用分页避免返回大量数据

### 3. 日志优化

- 生产环境使用 `info` 级别
- 避免记录敏感信息
- 定期清理旧日志文件

## 安全建议

### 1. 环境变量

- 不要将 `.env` 文件提交到 Git
- 使用强密码和复杂的数据库连接字符串
- 定期轮换密钥和 token

### 2. 输入验证

- 所有用户输入必须经过 Zod 验证
- 防止 SQL/NoSQL 注入
- 限制请求体大小

### 3. 安全头

- 已启用 Helmet 中间件
- 配置 CORS 白名单（生产环境）
- 使用 HTTPS（生产环境）

### 4. 错误处理

- 不要在错误响应中暴露敏感信息
- 记录详细错误日志用于调试
- 返回通用错误消息给客户端

## 监控和日志

### 1. 日志文件

- `logs/application-{date}.log` - 应用日志
- `logs/error-{date}.log` - 错误日志

### 2. 日志查看

```bash
# 查看最新日志
tail -f logs/application-$(date +%Y-%m-%d).log

# 查看错误日志
tail -f logs/error-$(date +%Y-%m-%d).log

# 搜索特定日志
grep "ERROR" logs/application-*.log
```

### 3. 监控指标

- 服务健康状态：`GET /health`
- 数据库连接状态
- 请求响应时间
- 错误率

## 常见问题

### 1. 数据库连接失败

**问题：** `MongooseError: Connection failed`

**解决：**
- 检查 `MONGODB_URI` 配置是否正确
- 确认 MongoDB 服务是否运行
- 检查网络连接和防火墙设置

### 2. TypeScript 编译错误

**问题：** `TS2307: Cannot find module`

**解决：**
- 运行 `pnpm install` 安装依赖
- 检查 `tsconfig.json` 配置
- 确认导入路径是否正确

### 3. 端口被占用

**问题：** `Error: listen EADDRINUSE: address already in use`

**解决：**
```bash
# 查找占用端口的进程
lsof -i :3000

# 杀死进程
kill -9 <PID>

# 或修改 .env 中的 PORT
```

## 相关资源

- [Express 官方文档](https://expressjs.com/)
- [TypeScript 官方文档](https://www.typescriptlang.org/)
- [Mongoose 官方文档](https://mongoosejs.com/)
- [Zod 官方文档](https://zod.dev/)
- [Winston 官方文档](https://github.com/winstonjs/winston)

## 维护者

- **项目负责人**: healthybear
- **创建日期**: 2026-04-28
- **最后更新**: 2026-04-29

## 许可证

MIT License
