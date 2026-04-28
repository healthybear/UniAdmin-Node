# config-management Specification

## Purpose
TBD - created by archiving change express-multi-project-backend. Update Purpose after archive.
## Requirements
### Requirement: 环境配置分层
系统 SHALL 支持多环境配置：development、test、production，通过 NODE_ENV 环境变量切换。

#### Scenario: 加载开发环境配置
- **WHEN** NODE_ENV 为 development
- **THEN** 加载 default.ts 和 development.ts 的合并配置

#### Scenario: 加载生产环境配置
- **WHEN** NODE_ENV 为 production
- **THEN** 加载 default.ts 和 production.ts 的合并配置

### Requirement: 配置目录结构
系统 SHALL 使用配置目录结构：config/index.ts（入口）、default.ts（默认）、development.ts、production.ts。

#### Scenario: 配置文件存在
- **WHEN** 应用启动
- **THEN** 从 config/ 目录加载对应环境的配置文件

### Requirement: 环境变量验证
系统 SHALL 使用 Zod 验证环境变量，启动时发现配置错误立即退出。

#### Scenario: 环境变量完整
- **WHEN** 所有必需的环境变量都已设置
- **THEN** 应用正常启动

#### Scenario: 环境变量缺失
- **WHEN** 缺少必需的环境变量
- **THEN** 抛出验证错误并退出进程

### Requirement: 配置项类型
系统 SHALL 提供类型化的配置对象，包含 server、databases、logging、cors 等配置项。

#### Scenario: 访问配置项
- **WHEN** 代码需要读取配置
- **THEN** 通过类型安全的配置对象访问，IDE 提供自动补全

### Requirement: 数据库配置
系统 SHALL 为每个项目提供独立的数据库配置，包含 uri 和 options。

#### Scenario: 读取项目数据库配置
- **WHEN** 项目需要连接数据库
- **THEN** 从 config.databases[projectName] 获取对应的连接配置

