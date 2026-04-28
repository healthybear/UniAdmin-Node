# shared-utilities Specification

## Purpose
TBD - created by archiving change express-multi-project-backend. Update Purpose after archive.
## Requirements
### Requirement: 共享中间件
系统 SHALL 提供可复用的中间件：errorHandler、logger、notFound、sanitizer。

#### Scenario: 使用共享中间件
- **WHEN** 配置 Express 应用
- **THEN** 从 shared/middlewares/ 导入并使用中间件

### Requirement: 响应工具类
系统 SHALL 提供 ResponseUtil 类，包含 success()、paginated()、error() 方法。

#### Scenario: 生成成功响应
- **WHEN** Controller 需要返回成功响应
- **THEN** 调用 ResponseUtil.success(data, message) 生成标准格式

### Requirement: 异步错误捕获
系统 SHALL 提供 asyncHandler 工具函数，自动捕获异步 Controller 中的错误。

#### Scenario: 捕获异步错误
- **WHEN** 异步 Controller 抛出错误
- **THEN** asyncHandler 捕获错误并传递给错误处理中间件

### Requirement: 类型定义
系统 SHALL 提供共享的 TypeScript 类型定义：ApiResponse、PaginatedResponse、ErrorResponse、BusinessError。

#### Scenario: 使用共享类型
- **WHEN** 定义 Controller 返回类型
- **THEN** 从 shared/types/ 导入标准类型定义

### Requirement: 常量定义
系统 SHALL 提供共享的常量定义：HTTP 状态码、业务错误码。

#### Scenario: 使用错误码常量
- **WHEN** 抛出业务错误
- **THEN** 从 shared/constants/errorCodes.ts 导入错误码常量

### Requirement: 日志工具
系统 SHALL 提供配置好的 Winston logger 实例，供全局使用。

#### Scenario: 记录日志
- **WHEN** 需要记录日志
- **THEN** 从 shared/utils/logger.ts 导入 logger 实例并调用对应方法

### Requirement: 数据库管理器
系统 SHALL 提供 DatabaseManager 单例，统一管理所有数据库连接。

#### Scenario: 获取数据库连接
- **WHEN** 项目需要数据库连接
- **THEN** 从 shared/utils/database.ts 导入 dbManager 并调用 connect() 方法

