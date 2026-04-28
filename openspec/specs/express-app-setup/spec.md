# express-app-setup Specification

## Purpose
TBD - created by archiving change express-multi-project-backend. Update Purpose after archive.
## Requirements
### Requirement: Express 应用初始化
系统 SHALL 创建并配置 Express 应用实例，包含必要的全局中间件。

#### Scenario: 应用成功初始化
- **WHEN** 应用启动时
- **THEN** Express 实例被创建并配置了 JSON 解析、CORS、Helmet、Compression 中间件

### Requirement: 中间件配置顺序
系统 SHALL 按照正确的顺序加载中间件：安全中间件 → 解析中间件 → 日志中间件 → 业务路由 → 错误处理。

#### Scenario: 中间件按顺序执行
- **WHEN** 请求到达服务器
- **THEN** 中间件按照配置顺序依次执行

### Requirement: 服务器启动
系统 SHALL 在指定端口启动 HTTP 服务器，并监听进程退出信号以实现优雅关闭。

#### Scenario: 服务器成功启动
- **WHEN** 执行启动命令
- **THEN** 服务器在配置的端口上监听请求，并输出启动日志

#### Scenario: 优雅关闭
- **WHEN** 收到 SIGINT 或 SIGTERM 信号
- **THEN** 服务器关闭所有数据库连接后退出进程

### Requirement: 请求体大小限制
系统 SHALL 限制请求体大小为 100kb，防止大文件上传占用资源。

#### Scenario: 请求体在限制内
- **WHEN** 请求体小于 100kb
- **THEN** 请求正常处理

#### Scenario: 请求体超过限制
- **WHEN** 请求体大于 100kb
- **THEN** 返回 413 Payload Too Large 错误

