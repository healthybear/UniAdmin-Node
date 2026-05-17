## Context

当前系统采用多项目架构，每个项目（demo、waisik）有独立的数据库和路由。项目初始化代码硬编码在 `server.ts` 中，路由注册硬编码在 `routes/index.ts` 中。这导致：
- 添加新项目需要修改多个核心文件
- 项目配置分散，格式不统一
- 缺少项目间依赖管理机制
- 无法动态启用/禁用项目

技术栈：Node.js + Express + TypeScript + MongoDB + Redis

## Goals / Non-Goals

**Goals:**
- 实现项目自动发现和注册机制
- 统一项目配置格式和验证规则
- 支持项目依赖关系管理（拓扑排序 + 循环检测）
- 支持项目生命周期钩子（加载前后、卸载前后）
- 支持项目优先级排序和启用/禁用
- 保持向后兼容，不破坏现有功能
- 启动时间增加控制在 100ms 以内

**Non-Goals:**
- 不实现项目热重载（未来扩展）
- 不实现完整的插件系统（未来扩展）
- 不拆分为微服务架构
- 不修改现有项目的业务逻辑

## Decisions

### 决策 1: 使用单例模式管理注册表和加载器

**选择**: ProjectRegistry 和 ProjectLoader 使用单例模式

**理由**:
- 全局唯一的项目注册表，避免状态不一致
- 简化依赖注入，任何模块都可以访问
- 符合现有代码风格（DatabaseManager、RedisManager 也是单例）

**替代方案**: 依赖注入容器
- 更灵活但增加复杂度
- 对当前项目规模来说过度设计

### 决策 2: 使用文件系统扫描实现自动发现

**选择**: 扫描 `src/projects/` 目录，查找 `project.config.ts` 文件

**理由**:
- 简单直观，符合约定优于配置原则
- 无需维护项目列表文件
- 支持动态添加项目（重启后生效）

**替代方案**: 中心化配置文件
- 需要手动维护项目列表
- 容易遗漏或出错

### 决策 3: 使用拓扑排序解析依赖关系

**选择**: 深度优先遍历 + 拓扑排序算法

**理由**:
- 确保依赖项先于依赖者加载
- 检测循环依赖，避免死锁
- 算法成熟，性能可控（O(V+E)）

**实现细节**:
```typescript
// 伪代码
function visit(projectName) {
  if (visiting.has(projectName)) throw CircularDependency
  visiting.add(projectName)
  for (dep of project.dependencies) visit(dep)
  visiting.delete(projectName)
  loadOrder.push(projectName)
}
```

### 决策 4: 配置文件使用 TypeScript 而非 JSON/YAML

**选择**: `project.config.ts` 使用 TypeScript 格式

**理由**:
- 类型安全，编译时检查
- 支持函数（routes.factory、生命周期钩子）
- 可以导入其他模块
- 与项目技术栈一致

**替代方案**: JSON/YAML
- 无法定义函数
- 缺少类型检查

### 决策 5: 路由工厂函数接收数据库连接参数

**选择**: `routes.factory(connection: Connection): Router`

**理由**:
- 每个项目使用独立的数据库连接
- 避免全局状态，提高可测试性
- 符合依赖注入原则

**实现示例**:
```typescript
routes: {
  factory: (connection) => createWaisikRoutes(connection)
}
```

### 决策 6: 运行时信息与配置分离

**选择**: 配置存储在 `projects` Map，运行时信息存储在 `runtimeInfo` Map

**理由**:
- 配置不可变，运行时信息可变
- 清晰的职责分离
- 便于状态管理和调试

**数据结构**:
```typescript
projects: Map<string, ProjectConfig>        // 配置
runtimeInfo: Map<string, ProjectRuntimeInfo> // 运行时状态
```

### 决策 7: 错误隔离策略

**选择**: 单个项目加载失败不影响其他项目

**理由**:
- 提高系统健壮性
- 部分功能可用优于完全不可用
- 便于调试和修复

**实现**:
```typescript
for (const project of projects) {
  try {
    await loadProject(project)
  } catch (error) {
    logger.error(`Failed to load ${project.name}`)
    // 继续加载其他项目
  }
}
```

## Risks / Trade-offs

### 风险 1: 启动时间增加

**风险**: 项目发现和依赖解析增加启动时间

**缓解措施**:
- 优化文件扫描（只扫描一级目录）
- 并行加载无依赖关系的项目（未来优化）
- 预期增加 < 100ms，可接受

### 风险 2: 配置文件格式错误

**风险**: 用户编写的配置文件可能不符合规范

**缓解措施**:
- 严格的 TypeScript 类型定义
- 运行时配置验证（必需字段、格式检查）
- 详细的错误提示
- 提供配置模板和文档

### 风险 3: 循环依赖

**风险**: 项目间可能存在循环依赖

**缓解措施**:
- 依赖解析时检测循环依赖
- 抛出清晰的错误信息（包含依赖链）
- 文档中说明如何避免循环依赖

### 风险 4: 向后兼容性

**风险**: 迁移过程中可能破坏现有功能

**缓解措施**:
- 提供详细的迁移指南
- 保留旧文件作为备份
- 提供回滚方案
- 充分测试后再部署

### Trade-off 1: 灵活性 vs 复杂度

**选择**: 引入新的抽象层（注册表、加载器）

**代价**: 增加代码复杂度和学习成本

**收益**: 显著提升可扩展性和可维护性

**评估**: 收益远大于代价，值得引入

### Trade-off 2: 自动发现 vs 显式配置

**选择**: 自动扫描文件系统

**代价**: 依赖文件系统结构和命名约定

**收益**: 无需手动维护项目列表

**评估**: 约定优于配置，符合现代框架设计理念

### Trade-off 3: 单例模式 vs 依赖注入

**选择**: 使用单例模式

**代价**: 全局状态，测试时需要清理

**收益**: 简单直观，易于使用

**评估**: 对当前项目规模合适，未来可重构

## Migration Plan

### 阶段 1: 准备（不影响现有系统）

1. 创建 `src/shared/project/` 模块
2. 为现有项目创建 `project.config.ts`
3. 编写单元测试（可选）

**验证**: TypeScript 编译通过

### 阶段 2: 迁移（开发环境）

1. 备份 `server.ts` 和 `routes/index.ts`
2. 更新两个文件使用新机制
3. 启动开发服务器
4. 测试所有 API 端点

**验证**: 所有功能正常工作

### 阶段 3: 清理

1. 删除旧的项目配置文件
2. 删除备份文件
3. 更新文档

**回滚策略**:
```bash
# 如果出现问题，立即回滚
cp src/server.backup.ts src/server.ts
cp src/routes/index.backup.ts src/routes/index.ts
npm run dev
```

### 部署检查清单

- [ ] TypeScript 编译通过
- [ ] 所有项目成功加载
- [ ] 所有 API 端点正常工作
- [ ] 健康检查通过
- [ ] 日志输出正常
- [ ] 性能指标正常（启动时间、内存占用）

## Open Questions

1. **是否需要支持项目热重载？**
   - 当前设计不支持，需要重启服务器
   - 未来可以扩展，但增加复杂度
   - 建议：暂不实现，观察实际需求

2. **是否需要项目版本兼容性检查？**
   - 当前设计支持 version 字段但不强制检查
   - 可以添加最低版本要求
   - 建议：暂不实现，未来根据需要添加

3. **是否需要项目权限控制？**
   - 当前设计支持项目级中间件
   - 可以在中间件中实现权限控制
   - 建议：由各项目自行实现

4. **是否需要项目间通信机制？**
   - 当前设计不支持
   - 可以通过共享服务或事件总线实现
   - 建议：暂不实现，避免过度耦合
