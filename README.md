# Uni Admin Node

统一后台 API 服务 - 支持多项目接入的 Express + TypeScript 后台框架

## 特性

- ✅ **多项目架构** - 支持多个项目独立接入，数据完全隔离
- ✅ **TypeScript** - 完整的类型安全支持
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
│   │   ├── validation.ts
│   │   ├── default.ts
│   │   ├── development.ts
│   │   └── production.ts
│   ├── shared/                   # 共享层
│   │   ├── middlewares/          # 中间件
│   │   ├── utils/                # 工具函数
│   │   ├── types/                # 类型定义
│   │   ├── constants/            # 常量
│   │   ├── errors/               # 错误类
│   │   └── database/             # 数据库管理
│   ├── projects/                 # 项目模块
│   │   └── demo/                 # 示例项目
│   │       ├── routes/
│   │       ├── controllers/
│   │       ├── services/
│   │       ├── models/
│   │       ├── types/
│   │       └── config/
│   └── routes/                   # 全局路由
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
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017
LOG_LEVEL=debug
```

### 3. 启动开发服务器

```bash
pnpm run dev
```

### 4. 构建生产版本

```bash
pnpm run build
pnpm start
```

## API 文档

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
- `1000-1999` - 用户相关错误
- `2000-2999` - 订单相关错误
- `3000-3999` - 商品相关错误
- `4000-4999` - 权限相关错误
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

## License

MIT
