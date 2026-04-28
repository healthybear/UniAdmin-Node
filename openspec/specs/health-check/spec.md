# health-check Specification

## Purpose
TBD - created by archiving change express-multi-project-backend. Update Purpose after archive.
## Requirements
### Requirement: 健康检查接口
系统 SHALL 提供 /health 和 /api/v1/health 接口，返回服务健康状态。

#### Scenario: 访问健康检查接口
- **WHEN** 请求 GET /health
- **THEN** 返回服务状态信息

### Requirement: 健康状态响应格式
系统 SHALL 返回包含 status、timestamp、uptime、databases、memory 的健康状态信息。

#### Scenario: 服务健康
- **WHEN** 所有数据库连接正常
- **THEN** 返回 `{ status: "ok", timestamp: <unix_timestamp>, uptime: <seconds>, databases: {...}, memory: {...} }`

#### Scenario: 服务异常
- **WHEN** 任一数据库连接失败
- **THEN** 返回 `{ status: "error", ... }` 并返回 503 状态码

### Requirement: 数据库状态检查
系统 SHALL 检查所有项目数据库的连接状态。

#### Scenario: 数据库连接正常
- **WHEN** 数据库连接处于 connected 状态
- **THEN** databases 字段显示 "{projectName}: connected"

#### Scenario: 数据库连接异常
- **WHEN** 数据库连接处于 disconnected 状态
- **THEN** databases 字段显示 "{projectName}: disconnected"

### Requirement: 内存使用信息
系统 SHALL 返回当前进程的内存使用情况。

#### Scenario: 返回内存信息
- **WHEN** 请求健康检查接口
- **THEN** memory 字段包含 used 和 total 内存大小（MB）

### Requirement: 服务运行时间
系统 SHALL 返回服务启动后的运行时间（秒）。

#### Scenario: 返回运行时间
- **WHEN** 请求健康检查接口
- **THEN** uptime 字段为服务启动至今的秒数

