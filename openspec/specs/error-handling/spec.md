# error-handling Specification

## Purpose
TBD - created by archiving change express-multi-project-backend. Update Purpose after archive.
## Requirements
### Requirement: 错误响应格式
系统 SHALL 返回统一的错误响应格式，包含 code、message、timestamp 字段，可选 details 字段。

#### Scenario: 返回业务错误
- **WHEN** 发生业务错误
- **THEN** 返回格式：`{ code: <error_code>, message: <error_message>, timestamp: <unix_timestamp> }`

#### Scenario: 返回参数验证错误
- **WHEN** 参数验证失败
- **THEN** 返回格式：`{ code: 2, message: "参数验证失败", details: { field: "error message" }, timestamp: <unix_timestamp> }`

### Requirement: 错误码体系
系统 SHALL 使用简单递增的错误码，按模块分段：0-999 通用错误，1000-1999 用户模块，2000-2999 订单模块。

#### Scenario: 使用标准错误码
- **WHEN** 抛出业务错误
- **THEN** 使用预定义的错误码常量

### Requirement: 自定义错误类
系统 SHALL 提供 BusinessError 类，用于抛出可预期的业务异常。

#### Scenario: 抛出业务异常
- **WHEN** 业务逻辑检测到错误条件
- **THEN** 抛出 BusinessError 实例，包含错误码和消息

### Requirement: 全局错误处理中间件
系统 SHALL 提供全局错误处理中间件，捕获所有未处理的异常并返回统一格式。

#### Scenario: 捕获业务异常
- **WHEN** Controller 或 Service 抛出 BusinessError
- **THEN** 中间件捕获并返回对应的错误响应

#### Scenario: 捕获系统异常
- **WHEN** 发生未预期的系统错误
- **THEN** 中间件记录错误日志，返回 500 错误响应，不暴露内部错误详情

### Requirement: 404 处理
系统 SHALL 为未匹配的路由返回 404 错误响应。

#### Scenario: 访问不存在的路由
- **WHEN** 请求的路由不存在
- **THEN** 返回 `{ code: 404, message: "Not Found", timestamp: <unix_timestamp> }`

