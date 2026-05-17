# 添加新项目指南

本指南将帮助你快速添加一个新项目到 uni-admin-node 系统中。

## 前置条件

- 已安装并配置好开发环境
- 熟悉 TypeScript 和 Express
- 了解项目的基本架构

## 步骤 1: 创建项目目录结构

```bash
mkdir -p src/projects/my-project/{routes,controllers,services,models,types}
```

推荐的目录结构：

```
src/projects/my-project/
├── project.config.ts    # 项目配置（必需）
├── routes/              # 路由定义
│   └── index.ts
├── controllers/         # 控制器
├── services/            # 业务逻辑
├── models/              # 数据模型
└── types/               # 类型定义
```

## 步骤 2: 创建项目配置文件

创建 `src/projects/my-project/project.config.ts`：

```typescript
/**
 * My Project 项目配置
 */

import { ProjectConfig } from '../../shared/project/types';
import { Router } from 'express';
import { Connection } from 'mongoose';

const config: ProjectConfig = {
  // ========== 基本信息 ==========
  projectName: 'my-project',           // 项目唯一标识（小写、连字符）
  displayName: '我的项目',              // 显示名称
  description: '项目功能描述',          // 项目描述
  version: '1.0.0',                    // 版本号
  author: 'your-name',                 // 作者

  // ========== 数据库配置 ==========
  database: {
    name: 'my_project_db',             // 数据库名称
    authSource: 'admin',               // 认证数据库（可选）
    options: {                         // 连接选项（可选）
      maxPoolSize: 10,
      minPoolSize: 2
    }
  },

  // ========== 路由配置 ==========
  routes: {
    prefix: '/api/v1/my-project',      // 路由前缀
    factory: (connection: Connection) => {
      // 创建路由实例
      const router = Router();
      
      // 定义路由
      router.get('/test', (req, res) => {
        res.json({ message: 'My project is working!' });
      });
      
      return router;
    },
    middlewares: []                    // 项目级中间件（可选）
  },

  // ========== 启用状态 ==========
  enabled: true,                       // 是否启用
  priority: 10,                        // 加载优先级（数字越大越先加载）

  // ========== 依赖管理 ==========
  dependencies: [],                    // 依赖的其他项目（可选）

  // ========== 健康检查 ==========
  health: {
    enabled: true,                     // 是否启用健康检查
    endpoint: '/health',               // 健康检查端点（可选）
    checker: async () => {             // 自定义健康检查函数（可选）
      // 执行健康检查逻辑
      return { status: 'healthy' };
    }
  },

  // ========== 生命周期钩子 ==========
  onBeforeLoad: async () => {
    console.log('My project is about to load...');
    // 执行加载前的初始化逻辑
  },

  onAfterLoad: async () => {
    console.log('My project loaded successfully!');
    // 执行加载后的初始化逻辑（如启动定时任务）
  },

  onBeforeUnload: async () => {
    console.log('My project is about to unload...');
    // 执行卸载前的清理逻辑（如停止定时任务）
  },

  onAfterUnload: async () => {
    console.log('My project unloaded successfully!');
    // 执行卸载后的清理逻辑
  },

  // ========== 自定义配置 ==========
  custom: {
    // 项目特定的自定义配置
    features: {
      enableCache: true,
      cacheExpiry: 3600
    }
  }
};

export default config;
```

## 步骤 3: 创建路由

创建 `src/projects/my-project/routes/index.ts`：

```typescript
import { Router } from 'express';
import { Connection } from 'mongoose';

export function createRoutes(connection: Connection): Router {
  const router = Router();

  // 测试路由
  router.get('/test', (req, res) => {
    res.json({ 
      message: 'My project routes working!',
      database: connection.name 
    });
  });

  // 添加更多路由...

  return router;
}
```

然后在 `project.config.ts` 中使用：

```typescript
import { createRoutes } from './routes';

const config: ProjectConfig = {
  // ...
  routes: {
    prefix: '/api/v1/my-project',
    factory: createRoutes
  }
};
```

## 步骤 4: 创建数据模型（可选）

创建 `src/projects/my-project/models/Item.ts`：

```typescript
import { Schema, model, Document } from 'mongoose';

export interface IItem extends Document {
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const itemSchema = new Schema<IItem>({
  name: { type: String, required: true },
  description: { type: String },
}, {
  timestamps: true
});

export const Item = model<IItem>('Item', itemSchema);
```

## 步骤 5: 启动服务器

```bash
pnpm run dev
```

查看启动日志，确认项目已成功加载：

```
[INFO]: Discovering projects...
[INFO]: Project registered: my-project
[INFO]: Loading project: my-project
[INFO]: Project loaded successfully: my-project
[INFO]: Project routes registered: my-project at /api/v1/my-project
```

## 步骤 6: 测试项目

```bash
# 测试项目路由
curl http://localhost:3000/api/v1/my-project/test

# 查看所有已加载项目
curl http://localhost:3000/projects

# 查看健康状态
curl http://localhost:3000/health
```

## 配置选项详解

### 必需字段

- `projectName`: 项目唯一标识，只能包含小写字母、数字、连字符和下划线
- `database.name`: 数据库名称
- `routes.prefix`: 路由前缀，必须以 `/` 开头
- `routes.factory`: 路由工厂函数，接收数据库连接，返回 Router 实例

### 可选字段

- `displayName`: 显示名称（默认使用 projectName）
- `description`: 项目描述
- `version`: 版本号
- `author`: 作者
- `enabled`: 是否启用（默认 true）
- `priority`: 加载优先级（默认 0，数字越大越先加载）
- `dependencies`: 依赖的其他项目名称数组
- `database.authSource`: 认证数据库
- `database.options`: MongoDB 连接选项
- `routes.middlewares`: 项目级中间件数组
- `health`: 健康检查配置
- `onBeforeLoad/onAfterLoad/onBeforeUnload/onAfterUnload`: 生命周期钩子
- `custom`: 自定义配置对象

## 项目依赖管理

如果你的项目依赖其他项目，可以在配置中声明：

```typescript
const config: ProjectConfig = {
  projectName: 'my-project',
  dependencies: ['base-project', 'auth-project'],
  // ...
};
```

系统会自动解析依赖关系，确保依赖项先加载。如果存在循环依赖，系统会抛出错误。

## 生命周期钩子使用场景

### onBeforeLoad
- 检查前置条件
- 初始化外部服务连接
- 加载配置文件

### onAfterLoad
- 启动定时任务
- 注册事件监听器
- 预热缓存

### onBeforeUnload
- 停止定时任务
- 取消事件监听器
- 保存状态

### onAfterUnload
- 关闭外部连接
- 清理临时文件
- 记录卸载日志

## 常见问题

### Q: 项目没有被发现？

**A:** 检查以下几点：
1. 配置文件名是否为 `project.config.ts`
2. 配置文件是否在项目根目录下（`src/projects/your-project/project.config.ts`）
3. 配置文件是否正确导出（`export default config`）
4. 查看服务器启动日志中的错误信息

### Q: 项目加载失败？

**A:** 检查以下几点：
1. 配置是否包含所有必需字段
2. `projectName` 格式是否正确（小写、连字符）
3. `routes.prefix` 是否以 `/` 开头
4. 数据库连接是否正常
5. 查看详细错误日志

### Q: 如何禁用某个项目？

**A:** 在项目配置中设置 `enabled: false`：

```typescript
const config: ProjectConfig = {
  // ...
  enabled: false
};
```

### Q: 如何调整项目加载顺序？

**A:** 使用 `priority` 字段，数字越大越先加载：

```typescript
const config: ProjectConfig = {
  // ...
  priority: 100  // 高优先级
};
```

或者使用 `dependencies` 声明依赖关系。

## 最佳实践

1. **命名规范**
   - 项目名使用小写和连字符：`my-project`
   - 数据库名使用下划线：`my_project_db`
   - 路由前缀使用连字符：`/api/v1/my-project`

2. **目录结构**
   - 保持与现有项目一致的目录结构
   - 使用 `routes/index.ts` 作为路由入口
   - 将业务逻辑放在 `services/` 中

3. **错误处理**
   - 使用 `BusinessError` 抛出业务错误
   - 使用 `asyncHandler` 包装异步路由处理器
   - 在生命周期钩子中妥善处理错误

4. **数据库隔离**
   - 每个项目使用独立的数据库
   - 不要在项目间共享数据库连接
   - 使用 `connection` 参数创建模型

5. **文档维护**
   - 在项目目录下添加 `README.md`
   - 记录 API 接口文档
   - 更新项目配置说明

## 下一步

- 查看 [项目注册机制架构文档](./project-registry-architecture.md)
- 查看 [项目注册机制迁移指南](./project-registry-migration-guide.md)
- 参考现有项目：`src/projects/demo/` 和 `src/projects/waisik/`
