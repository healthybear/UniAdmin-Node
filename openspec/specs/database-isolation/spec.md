# database-isolation Specification

## Purpose
TBD - created by archiving change express-multi-project-backend. Update Purpose after archive.
## Requirements
### Requirement: 独立数据库连接
系统 SHALL 为每个项目创建独立的 MongoDB 数据库连接。

#### Scenario: 项目连接独立数据库
- **WHEN** 项目模块初始化
- **THEN** 使用 mongoose.createConnection() 创建独立连接，连接到项目专属数据库

### Requirement: 数据库连接管理器
系统 SHALL 提供 DatabaseManager 类，统一管理所有项目的数据库连接。

#### Scenario: 注册项目连接
- **WHEN** 项目需要数据库连接
- **THEN** 通过 DatabaseManager.connect(projectName, uri) 创建并缓存连接

#### Scenario: 避免重复连接
- **WHEN** 同一项目多次请求连接
- **THEN** 返回已缓存的连接实例，不创建新连接

### Requirement: 连接池配置
系统 SHALL 配置合理的连接池大小：开发环境 maxPoolSize=10，生产环境 maxPoolSize=50。

#### Scenario: 开发环境连接池
- **WHEN** NODE_ENV 为 development
- **THEN** 连接池最大连接数为 10

#### Scenario: 生产环境连接池
- **WHEN** NODE_ENV 为 production
- **THEN** 连接池最大连接数为 50

### Requirement: 连接事件监听
系统 SHALL 监听数据库连接的 connected、error、disconnected 事件并记录日志。

#### Scenario: 连接成功日志
- **WHEN** 数据库连接成功
- **THEN** 记录 info 级别日志："{projectName} 数据库连接成功"

#### Scenario: 连接错误日志
- **WHEN** 数据库连接失败
- **THEN** 记录 error 级别日志，包含错误详情

### Requirement: 优雅关闭
系统 SHALL 在进程退出时关闭所有数据库连接。

#### Scenario: 进程退出时关闭连接
- **WHEN** 收到 SIGINT 或 SIGTERM 信号
- **THEN** 调用 DatabaseManager.disconnectAll() 关闭所有连接后退出

### Requirement: 连接超时配置
系统 SHALL 配置合理的超时时间：serverSelectionTimeoutMS=5000，socketTimeoutMS=45000。

#### Scenario: 连接超时
- **WHEN** 5 秒内无法连接到数据库
- **THEN** 抛出连接超时错误

