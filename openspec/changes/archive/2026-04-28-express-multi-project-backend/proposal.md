## Why

需要构建一个统一的后台 API 服务，支持多个不同项目（小程序、移动端等）接入。每个项目有独立的用户管理、权限、内容管理等功能，需要强隔离的数据存储和模块化的架构设计，以便快速接入新项目。

## What Changes

- 搭建基于 Express + TypeScript 的后台框架
- 实现多项目模块化架构，每个项目独立数据库（MongoDB）
- 建立统一的 API 响应格式和错误处理机制
- 实现 RESTful 风格的路由规范，支持 API 版本控制
- 配置日志系统（按大小分割、敏感信息脱敏、保留 30 天）
- 提供健康检查接口
- 建立共享层，抽取通用功能（中间件、工具函数、类型定义）

## Capabilities

### New Capabilities

- `express-app-setup`: Express 应用初始化、中间件配置、服务器启动
- `unified-response`: 统一的 API 响应格式（成功、错误、分页）
- `error-handling`: 全局错误处理、自定义错误类、错误码体系
- `logging-system`: Winston 日志系统、敏感信息脱敏、日志分割
- `config-management`: 环境配置管理、配置验证、多环境支持
- `database-isolation`: 多项目数据库隔离、连接池管理、优雅关闭
- `project-module`: 项目模块结构、路由注册、RESTful 规范
- `health-check`: 健康检查接口、数据库状态监控
- `shared-utilities`: 共享工具函数、类型定义、常量定义

### Modified Capabilities

<!-- 无现有能力需要修改 -->

## Impact

- 新建完整的项目目录结构（src/、config/、logs/）
- 引入核心依赖：express、mongoose、zod、winston、helmet、cors、compression
- 建立开发工作流：TypeScript 编译、nodemon 热重载
- 需要配置环境变量（.env 文件）
- 创建示例项目模块（demo）用于验证架构可行性
