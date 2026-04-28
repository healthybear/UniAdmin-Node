# project-module Specification

## Purpose
TBD - created by archiving change express-multi-project-backend. Update Purpose after archive.
## Requirements
### Requirement: 项目模块目录结构
系统 SHALL 为每个项目提供标准的目录结构：routes/、controllers/、services/、models/、validators/、types/、constants/、config/。

#### Scenario: 创建新项目模块
- **WHEN** 接入新项目
- **THEN** 在 projects/ 目录下创建项目文件夹，包含标准子目录

### Requirement: 路由静态注册
系统 SHALL 在主应用中手动注册每个项目的路由。

#### Scenario: 注册项目路由
- **WHEN** 应用启动
- **THEN** 在 app.ts 中使用 app.use('/api/v1/{project}', projectRouter) 注册路由

### Requirement: RESTful 路由规范
系统 SHALL 遵循 RESTful 风格定义路由：GET 获取、POST 创建、PUT 全量更新、PATCH 部分更新、DELETE 删除。

#### Scenario: 用户资源路由
- **WHEN** 定义用户相关路由
- **THEN** 使用标准 RESTful 路径：GET /users、GET /users/:id、POST /users、PUT /users/:id、DELETE /users/:id

### Requirement: API 版本控制
系统 SHALL 在 URL 路径中包含版本号 /api/v1/...，支持未来的版本演进。

#### Scenario: 访问 v1 API
- **WHEN** 客户端请求 /api/v1/demo/users
- **THEN** 路由到 demo 项目的 v1 版本用户接口

#### Scenario: 无版本号兼容
- **WHEN** 客户端请求 /api/demo/users（无版本号）
- **THEN** 默认路由到 v1 版本

### Requirement: 路由模块化
系统 SHALL 在项目的 routes/ 目录下按资源拆分路由文件，通过 index.ts 汇总导出。

#### Scenario: 路由文件组织
- **WHEN** 项目有多个资源（users、orders）
- **THEN** 创建 user.routes.ts、order.routes.ts，在 index.ts 中合并导出

### Requirement: 参数验证
系统 SHALL 使用 Zod 在路由层验证请求参数。

#### Scenario: 请求参数验证通过
- **WHEN** 请求参数符合 Zod schema
- **THEN** 继续执行 Controller 逻辑

#### Scenario: 请求参数验证失败
- **WHEN** 请求参数不符合 Zod schema
- **THEN** 返回 400 错误，包含详细的验证错误信息

### Requirement: Controller 层职责
系统 SHALL 在 Controller 层处理请求编排，调用 Service 层执行业务逻辑，返回统一格式响应。

#### Scenario: Controller 处理请求
- **WHEN** 路由匹配到 Controller 方法
- **THEN** Controller 调用 Service 获取数据，使用 ResponseUtil 返回响应

### Requirement: Service 层职责
系统 SHALL 在 Service 层处理业务逻辑和数据操作，与 Model 层交互。

#### Scenario: Service 执行业务逻辑
- **WHEN** Controller 调用 Service 方法
- **THEN** Service 执行业务逻辑，通过 Model 操作数据库，返回结果

### Requirement: Model 层定义
系统 SHALL 使用 Mongoose Schema 定义数据模型，使用项目独立的数据库连接。

#### Scenario: 定义 Model
- **WHEN** 创建数据模型
- **THEN** 使用项目的 connection.model() 创建 Model，确保使用独立数据库

