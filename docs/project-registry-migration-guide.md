# 项目注册机制迁移指南

**版本**: 1.0.0  
**日期**: 2026-05-17  
**作者**: Claude AI Assistant

---

## 📋 概述

本指南详细说明如何将现有的多项目架构迁移到新的项目注册机制。

### 迁移目标

- ✅ 消除硬编码的项目初始化
- ✅ 支持项目自动发现和加载
- ✅ 统一项目配置格式
- ✅ 支持项目依赖管理
- ✅ 支持项目生命周期钩子

### 迁移收益

- 🚀 添加新项目无需修改核心代码
- 🔧 支持项目动态启用/禁用
- 📊 统一的项目管理和监控
- 🔍 更好的项目隔离和依赖管理

---

## 🗂️ 文件变更清单

### 新增文件

```
src/
├── shared/
│   └── project/                          # 新增：项目管理模块
│       ├── types.ts                      # 项目配置类型定义
│       ├── ProjectRegistry.ts            # 项目注册表
│       ├── ProjectLoader.ts              # 项目加载器
│       └── index.ts                      # 模块导出
└── projects/
    ├── demo/
    │   └── project.config.ts             # 新增：Demo 项目配置
    └── waisik/
        └── project.config.ts             # 新增：Waisik 项目配置
```

### 修改文件

```
src/
├── server.ts                             # 修改：使用项目注册机制
└── routes/
    └── index.ts                          # 修改：自动注册项目路由
```

### 可删除文件（迁移完成后）

```
src/
└── projects/
    ├── demo/
    │   └── config/index.ts               # 旧配置文件（可删除）
    └── waisik/
        └── config/index.ts               # 旧配置文件（可删除）
```

---

## 🚀 迁移步骤

### 步骤 1: 创建项目管理模块

**工作量**: 10 分钟

1. 创建 `src/shared/project/` 目录
2. 复制以下文件到该目录：
   - `types.ts`
   - `ProjectRegistry.ts`
   - `ProjectLoader.ts`
   - `index.ts`

**验证**:
```bash
# 检查文件是否创建成功
ls -la src/shared/project/
```

---

### 步骤 2: 为现有项目创建配置文件

**工作量**: 15 分钟

#### 2.1 创建 Demo 项目配置

创建 `src/projects/demo/project.config.ts`：

```typescript
import { ProjectConfig } from '../../shared/project/types';
import demoRoutes from './routes';

const config: ProjectConfig = {
  projectName: 'demo',
  displayName: 'Demo 演示项目',
  description: 'Demo 项目，用于演示和测试',
  version: '1.0.0',
  
  database: {
    name: 'demo_db',
    authSource: 'waisik_db',
  },
  
  routes: {
    prefix: '/api/v1/demo',
    factory: () => demoRoutes,
  },
  
  enabled: true,
  priority: 5,
};

export default config;
```

#### 2.2 创建 Waisik 项目配置

创建 `src/projects/waisik/project.config.ts`：

```typescript
import { ProjectConfig } from '../../shared/project/types';
import { createWaisikRoutes } from './routes';

const config: ProjectConfig = {
  projectName: 'waisik',
  displayName: 'Waisik 探店小程序',
  description: '探店小程序后台管理系统',
  version: '1.0.0',
  
  database: {
    name: 'waisik_db',
    authSource: 'waisik_db',
  },
  
  routes: {
    prefix: '/api/v1/waisik',
    factory: (connection) => createWaisikRoutes(connection),
  },
  
  enabled: true,
  priority: 10,
  
  custom: {
    upload: {
      localPath: 'public/uploads/waisik',
      allowedFormats: ['image/jpeg', 'image/png', 'image/webp'],
      maxSize: 5 * 1024 * 1024
    }
  }
};

export default config;
```

**验证**:
```bash
# 检查配置文件是否创建成功
ls -la src/projects/*/project.config.ts
```

---

### 步骤 3: 备份现有文件

**工作量**: 2 分钟

```bash
# 备份 server.ts
cp src/server.ts src/server.backup.ts

# 备份 routes/index.ts
cp src/routes/index.ts src/routes/index.backup.ts
```

---

### 步骤 4: 更新 server.ts

**工作量**: 5 分钟

替换 `src/server.ts` 的内容为新版本（已提供在 `server.new.ts`）。

**关键变更**:

```typescript
// ❌ 旧代码（硬编码项目初始化）
import { demoConfig } from './projects/demo/config';
import waisikConfig from './projects/waisik/config';

await databaseManager.connect(demoConfig.projectName, {...});
await databaseManager.connect(waisikConfig.projectName, {...});

// ✅ 新代码（自动发现和加载）
import { projectRegistry, projectLoader } from './shared/project';

await projectRegistry.discoverProjects();
await projectLoader.loadAllProjects();
```

**完整步骤**:

1. 删除旧的 import 语句：
   ```typescript
   // 删除这些
   import { demoConfig } from './projects/demo/config';
   import waisikConfig from './projects/waisik/config';
   ```

2. 添加新的 import 语句：
   ```typescript
   import { projectRegistry, projectLoader } from './shared/project';
   ```

3. 替换项目初始化代码：
   ```typescript
   // 删除旧的硬编码初始化
   // await databaseManager.connect(demoConfig.projectName, {...});
   // await databaseManager.connect(waisikConfig.projectName, {...});
   
   // 使用新的自动加载
   await projectRegistry.discoverProjects();
   await projectLoader.loadAllProjects();
   ```

4. 更新优雅关闭逻辑：
   ```typescript
   // 添加项目卸载
   await projectLoader.unloadAllProjects();
   ```

**验证**:
```bash
# 检查语法错误
npx tsc --noEmit
```

---

### 步骤 5: 更新 routes/index.ts

**工作量**: 5 分钟

替换 `src/routes/index.ts` 的内容为新版本（已提供在 `index.new.ts`）。

**关键变更**:

```typescript
// ❌ 旧代码（硬编码路由注册）
import demoRoutes from '../projects/demo/routes';
import { createWaisikRoutes } from '../projects/waisik/routes';

router.use(demoConfig.routes.prefix, demoRoutes);
router.use(waisikConfig.routes.prefix, waisikRouter);

// ✅ 新代码（自动注册）
import { projectRegistry } from '../shared/project';

const projects = projectRegistry.getEnabledProjects();
for (const project of projects) {
  const runtimeInfo = projectRegistry.getRuntimeInfo(project.projectName);
  router.use(project.routes.prefix, runtimeInfo.router);
}
```

**验证**:
```bash
# 检查语法错误
npx tsc --noEmit
```

---

### 步骤 6: 测试迁移结果

**工作量**: 10 分钟

#### 6.1 启动服务器

```bash
npm run dev
```

#### 6.2 检查日志输出

应该看到类似的日志：

```
[INFO] Starting server...
[INFO] Initializing Redis connection...
[INFO] Redis connected successfully
[INFO] Discovering projects...
[INFO] Project registered: demo
[INFO] Project registered: waisik
[INFO] Project discovery completed { total: 2, enabled: 2, disabled: 0 }
[INFO] Project load order resolved { order: 'demo -> waisik' }
[INFO] Loading projects...
[INFO] Loading project: demo
[INFO] Database initialized for demo
[INFO] Router created for demo
[INFO] Project loaded successfully: demo { duration: '123ms' }
[INFO] Loading project: waisik
[INFO] Database initialized for waisik
[INFO] Router created for waisik
[INFO] Project loaded successfully: waisik { duration: '156ms' }
[INFO] Project loading completed { total: 2, success: 2, failed: 0 }
[INFO] Server started successfully
```

#### 6.3 测试 API 端点

```bash
# 测试主路由
curl http://localhost:3000/test-main

# 测试 Demo 项目
curl http://localhost:3000/api/v1/demo/test

# 测试 Waisik 项目
curl http://localhost:3000/api/v1/waisik/test

# 测试项目列表
curl http://localhost:3000/projects
```

#### 6.4 测试健康检查

```bash
curl http://localhost:3000/health
```

**预期响应**:
```json
{
  "code": 0,
  "message": "服务健康",
  "data": {
    "status": "healthy",
    "timestamp": "2026-05-17T...",
    "uptime": 123.456,
    "database": {
      "demo": true,
      "waisik": true
    },
    "redis": true
  }
}
```

---

### 步骤 7: 清理旧代码（可选）

**工作量**: 5 分钟

**⚠️ 警告**: 只有在确认新系统运行正常后才执行此步骤！

```bash
# 删除旧的项目配置文件
rm src/projects/demo/config/index.ts
rm src/projects/waisik/config/index.ts

# 删除备份文件（如果不再需要）
rm src/server.backup.ts
rm src/routes/index.backup.ts

# 删除临时文件
rm src/server.new.ts
rm src/routes/index.new.ts
```

---

## 🔄 回滚步骤

如果迁移出现问题，可以快速回滚：

```bash
# 1. 停止服务器
# Ctrl+C

# 2. 恢复备份文件
cp src/server.backup.ts src/server.ts
cp src/routes/index.backup.ts src/routes/index.ts

# 3. 重新启动服务器
npm run dev
```

---

## 📝 添加新项目指南

迁移完成后，添加新项目变得非常简单：

### 步骤 1: 创建项目目录

```bash
mkdir -p src/projects/new-project/{routes,controllers,services,models,types}
```

### 步骤 2: 创建项目配置

创建 `src/projects/new-project/project.config.ts`：

```typescript
import { ProjectConfig } from '../../shared/project/types';
import { createNewProjectRoutes } from './routes';

const config: ProjectConfig = {
  projectName: 'new-project',
  displayName: '新项目',
  description: '新项目描述',
  version: '1.0.0',
  
  database: {
    name: 'new_project_db',
    authSource: 'new_project_db',
  },
  
  routes: {
    prefix: '/api/v1/new-project',
    factory: (connection) => createNewProjectRoutes(connection),
  },
  
  enabled: true,
  priority: 0,
};

export default config;
```

### 步骤 3: 实现路由

创建 `src/projects/new-project/routes/index.ts`：

```typescript
import { Router } from 'express';
import { Connection } from 'mongoose';

export function createNewProjectRoutes(connection: Connection): Router {
  const router = Router();
  
  router.get('/test', (req, res) => {
    res.json({ message: 'New project working!' });
  });
  
  // 添加更多路由...
  
  return router;
}
```

### 步骤 4: 重启服务器

```bash
npm run dev
```

**就这么简单！** 新项目会自动被发现、加载和注册。

---

## 🐛 常见问题

### Q1: 项目没有被自动发现

**原因**: 配置文件名称或位置不正确

**解决方案**:
- 确保配置文件名为 `project.config.ts`
- 确保配置文件在项目根目录：`src/projects/<project-name>/project.config.ts`
- 检查配置文件是否导出了默认对象：`export default config;`

### Q2: 项目加载失败

**原因**: 配置验证失败或依赖缺失

**解决方案**:
- 检查日志中的错误信息
- 确保所有必需字段都已填写
- 检查依赖的项目是否存在且已启用

### Q3: 路由注册失败

**原因**: 路由工厂函数返回值不正确

**解决方案**:
- 确保 `routes.factory` 返回一个 Express Router 实例
- 检查路由工厂函数的参数是否正确

### Q4: 数据库连接失败

**原因**: 数据库配置不正确

**解决方案**:
- 检查 `database.name` 是否正确
- 检查 `database.authSource` 是否正确
- 确保 MongoDB 服务正在运行

### Q5: TypeScript 编译错误

**原因**: 类型导入路径不正确

**解决方案**:
```bash
# 重新编译
npx tsc --noEmit

# 检查错误信息并修复
```

---

## 📊 迁移检查清单

使用此清单确保迁移完整：

- [ ] 创建 `src/shared/project/` 模块
  - [ ] `types.ts`
  - [ ] `ProjectRegistry.ts`
  - [ ] `ProjectLoader.ts`
  - [ ] `index.ts`

- [ ] 为现有项目创建配置文件
  - [ ] `src/projects/demo/project.config.ts`
  - [ ] `src/projects/waisik/project.config.ts`

- [ ] 备份现有文件
  - [ ] `src/server.backup.ts`
  - [ ] `src/routes/index.backup.ts`

- [ ] 更新核心文件
  - [ ] `src/server.ts`
  - [ ] `src/routes/index.ts`

- [ ] 测试验证
  - [ ] TypeScript 编译通过
  - [ ] 服务器启动成功
  - [ ] 所有项目加载成功
  - [ ] API 端点正常工作
  - [ ] 健康检查正常

- [ ] 清理（可选）
  - [ ] 删除旧配置文件
  - [ ] 删除备份文件
  - [ ] 删除临时文件

---

## 🎯 下一步

迁移完成后，你可以：

1. **添加更多项目** - 按照"添加新项目指南"操作
2. **配置项目依赖** - 在 `dependencies` 字段声明依赖关系
3. **添加生命周期钩子** - 使用 `onBeforeLoad`、`onAfterLoad` 等钩子
4. **实现健康检查** - 为每个项目添加自定义健康检查逻辑
5. **监控项目状态** - 使用 `/projects` 端点查看所有项目状态

---

## 📞 获取帮助

如果遇到问题：

1. 检查日志输出
2. 查看"常见问题"部分
3. 使用回滚步骤恢复到旧版本
4. 联系开发团队

---

**祝迁移顺利！** 🎉
