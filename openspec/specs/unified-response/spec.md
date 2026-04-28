# unified-response Specification

## Purpose
TBD - created by archiving change express-multi-project-backend. Update Purpose after archive.
## Requirements
### Requirement: 成功响应格式
系统 SHALL 返回统一的成功响应格式，包含 code、message、data、timestamp 字段。

#### Scenario: 返回成功响应
- **WHEN** API 调用成功
- **THEN** 返回 JSON 格式：`{ code: 0, message: "success", data: {...}, timestamp: <unix_timestamp> }`

### Requirement: 分页响应格式
系统 SHALL 支持分页数据的响应格式，包含 list 和 pagination 信息。

#### Scenario: 返回分页数据
- **WHEN** API 返回列表数据且需要分页
- **THEN** 返回格式：`{ code: 0, message: "success", data: { list: [...], pagination: { page, pageSize, total, totalPages } }, timestamp: <unix_timestamp> }`

### Requirement: 响应工具类
系统 SHALL 提供 ResponseUtil 工具类，封装成功、分页、错误响应的生成方法。

#### Scenario: 使用工具类生成响应
- **WHEN** Controller 需要返回响应
- **THEN** 调用 ResponseUtil.success() 或 ResponseUtil.paginated() 生成标准格式

### Requirement: 时间戳格式
系统 SHALL 使用 Unix 时间戳（毫秒）作为 timestamp 字段值。

#### Scenario: 时间戳正确生成
- **WHEN** 生成响应
- **THEN** timestamp 字段为当前时间的 Unix 毫秒时间戳

