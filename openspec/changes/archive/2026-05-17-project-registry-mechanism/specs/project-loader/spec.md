## ADDED Requirements

### Requirement: 项目加载
系统 SHALL 按依赖顺序加载所有启用的项目。

#### Scenario: 加载所有项目
- **WHEN** 调用 loadAllProjects()
- **THEN** 系统按依赖顺序加载所有启用的项目并返回成功加载的数量

#### Scenario: 单个项目加载失败
- **WHEN** 某个项目加载失败
- **THEN** 系统记录错误、更新该项目状态为 FAILED，并继续加载其他项目

#### Scenario: 所有项目加载成功
- **WHEN** 所有项目都成功加载
- **THEN** 系统记录成功日志并返回项目总数

### Requirement: 数据库初始化
系统 SHALL 为每个项目初始化独立的数据库连接。

#### Scenario: 成功初始化数据库
- **WHEN** 项目配置包含有效的数据库配置
- **THEN** 系统创建数据库连接并保存到运行时信息中

#### Scenario: 数据库连接失败
- **WHEN** 数据库连接失败（如 URI 错误、认证失败）
- **THEN** 系统抛出错误并终止该项目的加载

#### Scenario: 使用自定义连接选项
- **WHEN** 项目配置指定了自定义的连接池大小等选项
- **THEN** 系统使用这些选项创建数据库连接

### Requirement: 路由创建
系统 SHALL 调用项目的路由工厂函数创建路由实例。

#### Scenario: 成功创建路由
- **WHEN** 调用 routes.factory(connection)
- **THEN** 系统获得 Router 实例并保存到运行时信息中

#### Scenario: 应用项目级中间件
- **WHEN** 项目配置包含 routes.middlewares
- **THEN** 系统将这些中间件应用到路由实例上

#### Scenario: 路由创建失败
- **WHEN** routes.factory 抛出错误
- **THEN** 系统记录错误并终止该项目的加载

### Requirement: 项目卸载
系统 SHALL 支持卸载已加载的项目。

#### Scenario: 卸载单个项目
- **WHEN** 调用 unloadProject(name)
- **THEN** 系统执行卸载钩子、关闭数据库连接、清理运行时信息

#### Scenario: 卸载所有项目
- **WHEN** 调用 unloadAllProjects()
- **THEN** 系统按加载顺序的逆序卸载所有项目

#### Scenario: 卸载不存在的项目
- **WHEN** 尝试卸载不存在的项目
- **THEN** 系统抛出项目不存在错误

### Requirement: 项目重载
系统 SHALL 支持重新加载项目。

#### Scenario: 重载项目
- **WHEN** 调用 reloadProject(name)
- **THEN** 系统先卸载项目，然后重新加载

#### Scenario: 重载失败
- **WHEN** 重新加载过程中发生错误
- **THEN** 系统记录错误并保持项目为卸载状态

### Requirement: 健康检查
系统 SHALL 提供项目健康检查功能。

#### Scenario: 项目健康
- **WHEN** 项目已加载且数据库连接正常
- **THEN** 健康检查返回 healthy 状态

#### Scenario: 项目不健康
- **WHEN** 项目加载失败或数据库连接断开
- **THEN** 健康检查返回 unhealthy 状态及错误详情

#### Scenario: 项目降级
- **WHEN** 项目已加载但自定义健康检查返回 degraded
- **THEN** 健康检查返回 degraded 状态

#### Scenario: 自定义健康检查
- **WHEN** 项目配置了自定义健康检查函数
- **THEN** 系统执行该函数并包含结果在健康检查响应中

### Requirement: 状态管理
系统 SHALL 跟踪和更新项目的加载状态。

#### Scenario: 状态转换
- **WHEN** 项目加载过程中
- **THEN** 状态依次为 UNLOADED -> LOADING -> LOADED

#### Scenario: 加载失败状态
- **WHEN** 项目加载失败
- **THEN** 状态更新为 FAILED 并保存错误信息

#### Scenario: 禁用项目状态
- **WHEN** 项目的 enabled 字段为 false
- **THEN** 状态保持为 DISABLED 且不尝试加载
