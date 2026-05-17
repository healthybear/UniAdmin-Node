# 项目注册机制架构设计文档

**版本**: 1.0.0  
**日期**: 2026-05-17  
**状态**: 设计完成，待实施

---

## 📋 目录

1. [概述](#概述)
2. [设计目标](#设计目标)
3. [架构设计](#架构设计)
4. [核心组件](#核心组件)
5. [工作流程](#工作流程)
6. [配置规范](#配置规范)
7. [扩展性设计](#扩展性设计)
8. [性能考虑](#性能考虑)
9. [安全性考虑](#安全性考虑)
10. [对比分析](#对比分析)

---

## 概述

### 背景

当前多项目架构存在以下问题：
- 项目初始化硬编码在 `server.ts` 中
- 路由注册硬编码在 `routes/index.ts` 中
- 添加新项目需要修改多个核心文件
- 缺少统一的项目管理机制

### 解决方案

引入**项目注册机制**，实现：
- 项目自动发现和加载
- 统一的项目配置格式
- 依赖关系管理
- 生命周期钩子支持

---

## 设计目标

### 功能目标

1. **自动发现** - 自动扫描并注册所有项目
2. **依赖管理** - 支持项目间依赖关系
3. **生命周期** - 支持项目加载/卸载钩子
4. **健康检查** - 支持项目级健康检查
5. **动态管理** - 支持项目启用/禁用

### 非功能目标

1. **易用性** - 添加新项目只需创建配置文件
2. **可维护性** - 清晰的代码结构和文档
3. **可扩展性** - 易于添加新功能
4. **性能** - 启动时间不显著增加
5. **向后兼容** - 不破坏现有功能

---

## 架构设计

### 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                      应用启动流程                             │
└─────────────────────────────────────────────────────────────┘

    1. Redis 初始化
           ↓
    2. 项目发现 (ProjectRegistry.discoverProjects)
           ↓
    3. 依赖解析 (ProjectRegistry.resolveDependencies)
           ↓
    4. 项目加载 (ProjectLoader.loadAllProjects)
           ├─→ 数据库连接
           ├─→ 路由创建
           └─→ 生命周期钩子
           ↓
    5. Express 应用创建
           ↓
    6. 路由注册 (自动)
           ↓
    7. 服务器启动


┌─────────────────────────────────────────────────────────────┐
│                      模块关系图                               │
└─────────────────────────────────────────────────────────────┘

    ┌──────────────────┐
    │   server.ts      │  启动入口
    └────────┬─────────┘
             │
    ┌────────▼─────────┐
    │ ProjectRegistry  │  项目注册表
    │  - discover()    │  - 扫描项目
    │  - register()    │  - 注册配置
    │  - resolve()     │  - 解析依赖
    └────────┬─────────┘
             │
    ┌────────▼─────────┐
    │ ProjectLoader    │  项目加载器
    │  - loadAll()     │  - 加载所有项目
    │  - loadOne()     │  - 加载单个项目
    │  - unload()      │  - 卸载项目
    └────────┬─────────┘
             │
    ┌────────▼─────────┐
    │ DatabaseManager  │  数据库管理
    │ RedisManager     │  Redis 管理
    └──────────────────┘


┌─────────────────────────────────────────────────────────────┐
│                      数据流图                                 │
└─────────────────────────────────────────────────────────────┘

  项目配置文件                注册表                运行时信息
  ┌──────────┐              ┌──────┐              ┌──────────┐
  │ demo/    │─────────────→│ Map  │─────────────→│ Runtime  │
  │ project. │  register()  │<name,│  load()      │ Info     │
  │ config   │              │config│              │          │
  └──────────┘              └──────┘              └──────────┘
                                │                       │
  ┌──────────┐                  │                       │
  │ waisik/  │──────────────────┘                       │
  │ project. │                                           │
  │ config   │                                           │
  └──────────┘                                           │
                                                         │
                                                    ┌────▼────┐
                                                    │ Express │
                                                    │ Router  │
                                                    └─────────┘
```

### 目录结构

```
src/
├── shared/
│   ├── project/                    # 项目管理模块
│   │   ├── types.ts               # 类型定义
│   │   ├── ProjectRegistry.ts     # 注册表
│   │   ├── ProjectLoader.ts       # 加载器
│   │   └── index.ts               # 导出
│   ├── database/
│   ├── redis/
│   └── ...
├── projects/
│   ├── demo/
│   │   ├── project.config.ts      # 项目配置
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   └── models/
│   └── waisik/
│       ├── project.config.ts      # 项目配置
│       └── ...
├── routes/
│   └── index.ts                   # 主路由（自动注册）
└── server.ts                      # 启动入口
```

---

## 核心组件

### 1. ProjectRegistry（项目注册表）

**职责**:
- 管理所有项目的配置
- 自动发现项目
- 解析依赖关系
- 维护加载顺序

**核心方法**:
```typescript
class ProjectRegistry {
  register(config: ProjectConfig): void
  discoverProjects(): Promise<void>
  getEnabledProjects(): ProjectConfig[]
  getProject(name: string): ProjectConfig | undefined
  getRuntimeInfo(name: string): ProjectRuntimeInfo | undefined
  resolveDependencies(): void
}
```

**特性**:
- 单例模式
- 依赖拓扑排序
- 循环依赖检测
- 配置验证

### 2. ProjectLoader（项目加载器）

**职责**:
- 加载和卸载项目
- 初始化数据库连接
- 创建路由实例
- 执行生命周期钩子

**核心方法**:
```typescript
class ProjectLoader {
  loadAllProjects(): Promise<number>
  loadProject(project: ProjectConfig): Promise<void>
  unloadProject(projectName: string): Promise<void>
  reloadProject(projectName: string): Promise<void>
  getProjectHealth(projectName: string): Promise<HealthStatus>
}
```

**特性**:
- 单例模式
- 错误隔离
- 健康检查
- 优雅卸载

### 3. ProjectConfig（项目配置）

**职责**:
- 定义项目的所有配置
- 提供类型安全
- 支持自定义扩展

**核心字段**:
```typescript
interface ProjectConfig {
  // 基本信息
  projectName: string
  displayName?: string
  description?: string
  version?: string
  
  // 数据库配置
  database: ProjectDatabaseConfig
  
  // 路由配置
  routes: ProjectRoutesConfig
  
  // 启用状态
  enabled: boolean
  priority?: number
  
  // 依赖管理
  dependencies?: string[]
  
  // 生命周期钩子
  onBeforeLoad?: () => Promise<void>
  onAfterLoad?: () => Promise<void>
  onBeforeUnload?: () => Promise<void>
  onAfterUnload?: () => Promise<void>
  
  // 自定义配置
  custom?: Record<string, any>
}
```

---

## 工作流程

### 启动流程

```
1. 应用启动
   └─→ server.ts

2. Redis 初始化
   └─→ redisManager.connect()

3. 项目发现
   └─→ projectRegistry.discoverProjects()
       ├─→ 扫描 projects/ 目录
       ├─→ 查找 project.config.ts
       ├─→ 动态导入配置
       ├─→ 验证配置
       └─→ 注册到注册表

4. 依赖解析
   └─→ projectRegistry.resolveDependencies()
       ├─→ 拓扑排序
       ├─→ 循环依赖检测
       └─→ 确定加载顺序

5. 项目加载
   └─→ projectLoader.loadAllProjects()
       └─→ 对每个项目:
           ├─→ onBeforeLoad()
           ├─→ 初始化数据库
           ├─→ 创建路由
           ├─→ onAfterLoad()
           └─→ 更新运行时信息

6. Express 应用创建
   └─→ createApp()

7. 路由注册
   └─→ createRoutes()
       └─→ 自动注册所有项目路由

8. 服务器启动
   └─→ startServers()
```

### 项目加载流程

```
ProjectLoader.loadProject(project)
    │
    ├─→ 1. 更新状态: LOADING
    │
    ├─→ 2. 执行 onBeforeLoad()
    │      └─→ 项目自定义初始化逻辑
    │
    ├─→ 3. 初始化数据库
    │      ├─→ 构建数据库 URI
    │      ├─→ 创建连接
    │      └─→ 验证连接
    │
    ├─→ 4. 创建路由
    │      ├─→ 调用 routes.factory()
    │      ├─→ 应用中间件
    │      └─→ 返回 Router 实例
    │
    ├─→ 5. 执行 onAfterLoad()
    │      └─→ 项目自定义后处理逻辑
    │
    └─→ 6. 更新状态: LOADED
           └─→ 保存 connection 和 router
```

### 依赖解析算法

```
resolveDependencies()
    │
    ├─→ 1. 初始化
    │      ├─→ visited = Set()
    │      ├─→ visiting = Set()
    │      └─→ order = []
    │
    ├─→ 2. 按优先级排序项目
    │      └─→ sort by priority DESC
    │
    └─→ 3. 深度优先遍历
           └─→ visit(projectName)
               ├─→ if visited: return
               ├─→ if visiting: throw CircularDependency
               ├─→ visiting.add(projectName)
               ├─→ for each dependency:
               │   └─→ visit(dependency)
               ├─→ visiting.delete(projectName)
               ├─→ visited.add(projectName)
               └─→ order.push(projectName)
```

---

## 配置规范

### 必需字段

```typescript
{
  projectName: string,        // 项目唯一标识
  database: {
    name: string             // 数据库名称
  },
  routes: {
    prefix: string,          // 路由前缀
    factory: Function        // 路由工厂函数
  },
  enabled: boolean           // 是否启用
}
```

### 可选字段

```typescript
{
  displayName: string,       // 显示名称
  description: string,       // 项目描述
  version: string,           // 版本号
  priority: number,          // 加载优先级
  dependencies: string[],    // 依赖项目
  health: {...},            // 健康检查配置
  onBeforeLoad: Function,    // 加载前钩子
  onAfterLoad: Function,     // 加载后钩子
  custom: {...}             // 自定义配置
}
```

### 命名规范

- **projectName**: 小写字母、数字、连字符、下划线，如 `waisik`, `user-center`
- **displayName**: 中文或英文，如 `Waisik 探店小程序`
- **routes.prefix**: 以 `/` 开头，如 `/api/v1/waisik`
- **database.name**: 以 `_db` 结尾，如 `waisik_db`

### 配置示例

```typescript
const config: ProjectConfig = {
  projectName: 'waisik',
  displayName: 'Waisik 探店小程序',
  description: '探店小程序后台管理系统',
  version: '1.0.0',
  
  database: {
    name: 'waisik_db',
    authSource: 'waisik_db',
    options: {
      maxPoolSize: 10,
      minPoolSize: 2
    }
  },
  
  routes: {
    prefix: '/api/v1/waisik',
    factory: (connection) => createWaisikRoutes(connection),
    middlewares: [authMiddleware, loggingMiddleware]
  },
  
  enabled: true,
  priority: 10,
  
  dependencies: ['user-center'], // 依赖用户中心项目
  
  health: {
    enabled: true,
    endpoint: '/health',
    checker: async () => ({
      status: 'healthy',
      details: { uptime: process.uptime() }
    })
  },
  
  onBeforeLoad: async () => {
    console.log('Waisik is loading...');
  },
  
  onAfterLoad: async () => {
    console.log('Waisik loaded!');
  },
  
  custom: {
    upload: {
      maxSize: 5 * 1024 * 1024
    }
  }
};
```

---

## 扩展性设计

### 1. 插件系统（未来）

可以基于当前架构扩展为完整的插件系统：

```typescript
interface ProjectPlugin extends ProjectConfig {
  install(app: Application): Promise<void>
  uninstall(): Promise<void>
  configure(options: any): void
}
```

### 2. 热重载（未来）

支持项目热重载，无需重启服务器：

```typescript
projectLoader.reloadProject('waisik')
```

### 3. 项目市场（未来）

支持从远程仓库安装项目：

```typescript
projectMarket.install('npm:@company/project-name')
```

### 4. 项目模板（未来）

提供项目脚手架：

```bash
npm run create-project -- --name=new-project --template=rest-api
```

---

## 性能考虑

### 启动性能

**优化措施**:
1. 并行加载项目（如果无依赖关系）
2. 延迟加载非关键项目
3. 缓存项目配置

**性能指标**:
- 项目发现: < 100ms
- 单个项目加载: < 500ms
- 总启动时间增加: < 1s

### 运行时性能

**优化措施**:
1. 路由注册一次性完成
2. 运行时信息缓存
3. 避免重复查询

**性能指标**:
- 路由查找: O(1)
- 项目信息查询: O(1)
- 无运行时性能损失

---

## 安全性考虑

### 配置验证

- 严格的类型检查
- 必需字段验证
- 格式验证（projectName、prefix 等）
- 依赖存在性验证

### 隔离性

- 项目间数据库隔离
- 项目间路由隔离
- 错误隔离（一个项目失败不影响其他项目）

### 权限控制

- 项目级中间件支持
- 可以为每个项目配置独立的认证逻辑

---

## 对比分析

### 迁移前 vs 迁移后

| 方面 | 迁移前 | 迁移后 |
|------|--------|--------|
| **添加新项目** | 修改 3+ 个文件 | 创建 1 个配置文件 |
| **项目管理** | 分散在多个文件 | 集中在注册表 |
| **依赖管理** | 手动管理 | 自动解析 |
| **启用/禁用** | 注释代码 | 修改配置 |
| **健康检查** | 无统一机制 | 内置支持 |
| **代码行数** | server.ts ~135行 | server.ts ~80行 |
| **可维护性** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **可扩展性** | ⭐⭐ | ⭐⭐⭐⭐⭐ |

### 优势

✅ **易用性**: 添加新项目只需创建配置文件  
✅ **可维护性**: 清晰的代码结构，易于理解  
✅ **可扩展性**: 易于添加新功能（插件、热重载等）  
✅ **灵活性**: 支持项目启用/禁用、优先级、依赖  
✅ **健壮性**: 配置验证、错误隔离、循环依赖检测  

### 劣势

⚠️ **复杂度**: 引入了新的抽象层  
⚠️ **学习成本**: 需要理解新的配置格式  
⚠️ **启动时间**: 略微增加（< 1s）  

---

## 总结

项目注册机制是对现有多项目架构的重要优化，它：

1. **解决了核心痛点** - 消除硬编码，支持自动发现
2. **提升了开发效率** - 添加新项目更简单
3. **增强了可维护性** - 代码更清晰，职责更明确
4. **为未来扩展奠定基础** - 可以演进为完整的插件系统

**推荐立即实施！**

---

**文档版本**: 1.0.0  
**最后更新**: 2026-05-17  
**维护者**: 开发团队
