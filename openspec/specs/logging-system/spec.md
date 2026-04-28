# logging-system Specification

## Purpose
TBD - created by archiving change express-multi-project-backend. Update Purpose after archive.
## Requirements
### Requirement: 日志级别
系统 SHALL 支持 error、warn、info、http、debug 五个日志级别。

#### Scenario: 开发环境日志级别
- **WHEN** NODE_ENV 为 development
- **THEN** 记录 debug 及以上级别的日志

#### Scenario: 生产环境日志级别
- **WHEN** NODE_ENV 为 production
- **THEN** 记录 info 及以上级别的日志

### Requirement: 日志输出目标
系统 SHALL 将日志输出到文件和控制台（开发环境）。

#### Scenario: 错误日志单独存储
- **WHEN** 记录 error 级别日志
- **THEN** 同时写入 logs/error.log 和 logs/combined.log

#### Scenario: 综合日志存储
- **WHEN** 记录任何级别日志
- **THEN** 写入 logs/combined.log

#### Scenario: 开发环境控制台输出
- **WHEN** NODE_ENV 为 development
- **THEN** 日志同时输出到控制台，带颜色格式化

### Requirement: 日志文件分割
系统 SHALL 按大小分割日志文件，单文件最大 20MB，最多保留 30 个文件（30 天）。

#### Scenario: 日志文件达到大小限制
- **WHEN** 日志文件大小达到 20MB
- **THEN** 自动创建新文件，旧文件重命名为带时间戳的归档文件

#### Scenario: 日志文件超过保留数量
- **WHEN** 日志文件数量超过 30 个
- **THEN** 自动删除最旧的日志文件

### Requirement: 敏感信息脱敏
系统 SHALL 自动脱敏日志中的敏感字段：password、token、accessToken、refreshToken、secret、apiKey、creditCard、idCard。

#### Scenario: 密码字段脱敏
- **WHEN** 日志内容包含 password 字段
- **THEN** 字段值替换为 "******"

#### Scenario: Token 字段脱敏
- **WHEN** 日志内容包含 token 类字段
- **THEN** 只保留首尾字符，中间替换为 "***"

### Requirement: 请求日志
系统 SHALL 记录所有 HTTP 请求的基本信息。

#### Scenario: 记录请求日志
- **WHEN** 收到 HTTP 请求
- **THEN** 记录 method、url、ip、userAgent、duration 信息

### Requirement: 日志格式
系统 SHALL 使用 JSON 格式记录日志，包含 level、timestamp、message 等字段。

#### Scenario: 日志 JSON 格式
- **WHEN** 记录日志
- **THEN** 输出格式为：`{ "level": "info", "timestamp": "2026-04-29T10:30:00.000Z", "message": "...", ... }`

