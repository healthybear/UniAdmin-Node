## Why

当前多项目架构存在硬编码问题：每次添加新项目都需要修改 `server.ts` 和 `routes/index.ts` 等核心文件，导致代码耦合度高、维护困难。项目注册机制通过自动发现和加载项目，消除硬编码，提升系统的可扩展性和可维护性。

## What Changes

- 新增项目管理模块 (`src/shared/project/`)，包含项目注册表、加载器和类型定义
- 为每个项目添加标准化配置文件 (`project.config.ts`)
- 重构 `server.ts` 使用自动项目发现和加载机制
- 重构 `routes/index.ts` 实现自动路由注册
- 支持项目依赖管理、优先级排序和生命周期钩子
- 支持项目启用/禁用、健康检查和运行时状态管理

## Capabilities

### New Capabilities

- `project-registry`: 项目注册表，负责项目的发现、注册、依赖解析和加载顺序管理
- `project-loader`: 项目加载器，负责项目的加载、卸载、数据库初始化和路由创建
- `project-configuration`: 项目配置规范，定义统一的项目配置格式和验证规则
- `project-lifecycle`: 项目生命周期管理，支持加载前后钩子和优雅卸载

### Modified Capabilities

<!-- 无现有能力需要修改 -->

## Impact

**新增文件**:
- `src/shared/project/types.ts` - 类型定义
- `src/shared/project/ProjectRegistry.ts` - 注册表实现
- `src/shared/project/ProjectLoader.ts` - 加载器实现
- `src/shared/project/index.ts` - 模块导出
- `src/projects/*/project.config.ts` - 各项目配置文件

**修改文件**:
- `src/server.ts` - 使用项目注册机制替代硬编码初始化
- `src/routes/index.ts` - 使用自动路由注册替代硬编码注册

**影响范围**:
- 所有现有项目需要创建配置文件
- 启动流程变更（增加项目发现和依赖解析步骤）
- 添加新项目的方式变更（只需创建配置文件，无需修改核心代码）

**向后兼容性**:
- 完全向后兼容，不影响现有 API 和功能
- 旧的项目配置文件可以在迁移完成后删除
