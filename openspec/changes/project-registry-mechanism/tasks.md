# 项目注册机制实施任务清单

## 1. 创建项目管理模块

- [x] 1.1 创建 `src/shared/project/` 目录
- [x] 1.2 创建 `src/shared/project/types.ts` - 定义所有类型接口
- [x] 1.3 创建 `src/shared/project/ProjectRegistry.ts` - 实现项目注册表
- [x] 1.4 创建 `src/shared/project/ProjectLoader.ts` - 实现项目加载器
- [x] 1.5 创建 `src/shared/project/index.ts` - 导出模块接口

## 2. 实现项目注册表

- [x] 2.1 实现 `register()` 方法 - 注册单个项目配置
- [x] 2.2 实现 `discoverProjects()` 方法 - 自动扫描并注册所有项目
- [x] 2.3 实现 `resolveDependencies()` 方法 - 拓扑排序和循环依赖检测
- [x] 2.4 实现 `validateConfig()` 方法 - 配置验证（必需字段、格式检查）
- [x] 2.5 实现 `getEnabledProjects()` 方法 - 获取启用的项目列表
- [x] 2.6 实现 `getProject()` 方法 - 获取单个项目配置
- [x] 2.7 实现 `getRuntimeInfo()` 方法 - 获取项目运行时信息
- [x] 2.8 实现 `getStatistics()` 方法 - 获取项目统计信息

## 3. 实现项目加载器

- [x] 3.1 实现 `loadAllProjects()` 方法 - 加载所有启用的项目
- [x] 3.2 实现 `loadProject()` 方法 - 加载单个项目
- [x] 3.3 实现 `initializeDatabase()` 方法 - 初始化项目数据库连接
- [x] 3.4 实现 `createRouter()` 方法 - 创建项目路由实例
- [x] 3.5 实现 `unloadProject()` 方法 - 卸载单个项目
- [x] 3.6 实现 `unloadAllProjects()` 方法 - 卸载所有项目
- [x] 3.7 实现 `reloadProject()` 方法 - 重新加载项目
- [x] 3.8 实现 `getProjectHealth()` 方法 - 获取项目健康状态
- [x] 3.9 实现 `getAllProjectsHealth()` 方法 - 获取所有项目健康状态

## 4. 实现生命周期钩子支持

- [x] 4.1 在 `loadProject()` 中调用 `onBeforeLoad` 钩子
- [x] 4.2 在 `loadProject()` 中调用 `onAfterLoad` 钩子
- [x] 4.3 在 `unloadProject()` 中调用 `onBeforeUnload` 钩子
- [x] 4.4 在 `unloadProject()` 中调用 `onAfterUnload` 钩子
- [x] 4.5 添加钩子错误处理和日志记录
- [x] 4.6 添加钩子执行时间记录和警告

## 5. 为现有项目创建配置文件

- [x] 5.1 创建 `src/projects/demo/project.config.ts`
- [x] 5.2 创建 `src/projects/waisik/project.config.ts`
- [x] 5.3 验证配置文件格式正确（TypeScript 编译通过）

## 6. 更新服务器启动逻辑

- [x] 6.1 备份 `src/server.ts` 为 `src/server.backup.ts`
- [x] 6.2 在 `server.ts` 中导入项目管理模块
- [x] 6.3 删除硬编码的项目导入语句
- [x] 6.4 添加 `projectRegistry.discoverProjects()` 调用
- [x] 6.5 添加 `projectLoader.loadAllProjects()` 调用
- [x] 6.6 在优雅关闭中添加 `projectLoader.unloadAllProjects()` 调用
- [x] 6.7 验证服务器启动成功

## 7. 更新路由注册逻辑

- [x] 7.1 备份 `src/routes/index.ts` 为 `src/routes/index.backup.ts`
- [x] 7.2 在 `routes/index.ts` 中导入项目注册表
- [x] 7.3 删除硬编码的项目路由导入语句
- [x] 7.4 实现自动路由注册循环
- [x] 7.5 添加项目信息 API 端点 (`/projects`)
- [x] 7.6 验证所有路由正常工作

## 8. 测试和验证

- [x] 8.1 验证 TypeScript 编译通过 (`npx tsc --noEmit`)
- [x] 8.2 启动开发服务器并检查日志输出
- [x] 8.3 验证所有项目成功加载
- [x] 8.4 测试主路由 (`/test-main`)
- [x] 8.5 测试 Demo 项目路由 (`/api/v1/demo/test`)
- [x] 8.6 测试 Waisik 项目路由 (`/api/v1/waisik/test`)
- [x] 8.7 测试项目信息端点 (`/projects`)
- [x] 8.8 测试健康检查端点 (`/health`)
- [x] 8.9 验证项目依赖解析正确（检查日志中的加载顺序）
- [ ] 8.10 验证错误隔离（手动破坏一个项目配置，确认其他项目仍能加载）

## 9. 文档更新

- [x] 9.1 创建迁移指南文档 (`docs/project-registry-migration-guide.md`)
- [x] 9.2 创建架构设计文档 (`docs/project-registry-architecture.md`)
- [x] 9.3 更新 README.md - 添加项目注册机制说明
- [x] 9.4 创建添加新项目指南
- [x] 9.5 添加配置文件模板和示例

## 10. 清理和优化

- [x] 10.1 删除旧的项目配置文件 (`src/projects/*/config/index.ts`)
- [x] 10.2 删除备份文件（确认无问题后）
- [x] 10.3 运行代码格式化 (`npm run format`)
- [x] 10.4 运行 ESLint 检查 (`npm run lint`)
- [x] 10.5 检查并优化日志输出
- [x] 10.6 添加性能监控（启动时间、内存占用）

## 11. 提交和归档

- [ ] 11.1 创建 Git commit - 项目注册机制实现
- [ ] 11.2 更新 CHANGELOG（如果有）
- [ ] 11.3 验证所有文件都已正确提交
- [ ] 11.4 归档 OpenSpec 变更
