# Multi-Mode Configuration Capability

## Purpose

提供多运行模式配置能力，支持本地开发、真机测试和生产部署的环境切换。

## Requirements

### Requirement: 运行模式定义
系统 SHALL 支持三种运行模式：local（本地开发）、ngrok（真机测试）、production（生产部署）。

#### Scenario: local 模式
- **WHEN** 设置 SERVER_MODE=local
- **THEN** 系统使用本地开发配置，默认 HTTP，可选 HTTPS

#### Scenario: ngrok 模式
- **WHEN** 设置 SERVER_MODE=ngrok
- **THEN** 系统使用 ngrok 配置，HTTP 服务器监听本地端口，等待 ngrok 转发

#### Scenario: production 模式
- **WHEN** 设置 SERVER_MODE=production
- **THEN** 系统使用生产配置，HTTP 服务器监听内部端口，HTTPS 由 Nginx 处理

### Requirement: 配置文件分离
系统 SHALL 支持按模式分离配置文件，每个模式有独立的 .env 文件。

#### Scenario: 加载开发环境配置
- **WHEN** 启动开发环境
- **THEN** 系统加载 .env.development 配置

#### Scenario: 加载 ngrok 配置
- **WHEN** 启动 ngrok 模式
- **THEN** 系统加载 .env.ngrok 配置

#### Scenario: 加载生产配置
- **WHEN** 启动生产环境
- **THEN** 系统加载 .env.production 配置

### Requirement: 配置优先级
系统 SHALL 按照优先级加载配置：环境变量 > .env.local > .env.{mode} > .env > 默认值。

#### Scenario: 环境变量覆盖
- **WHEN** 同时存在环境变量和配置文件
- **THEN** 环境变量的值优先使用

#### Scenario: 个人配置覆盖
- **WHEN** 存在 .env.local 文件
- **THEN** .env.local 的配置覆盖 .env.{mode}

#### Scenario: 使用默认值
- **WHEN** 配置项在所有配置源中都不存在
- **THEN** 系统使用代码中定义的默认值

### Requirement: 配置验证
系统 SHALL 在启动时验证配置的完整性和有效性。

#### Scenario: 验证必需配置
- **WHEN** 启动服务器
- **THEN** 检查所有必需的配置项是否存在

#### Scenario: 验证配置值类型
- **WHEN** 读取配置值
- **THEN** 验证值的类型是否正确（如端口号必须是数字）

#### Scenario: 配置冲突检测
- **WHEN** 配置存在逻辑冲突（如 HTTPS 启用但无证书路径）
- **THEN** 系统报错并提供清晰的错误信息

### Requirement: 公开访问地址配置
系统 SHALL 支持配置公开访问地址（PUBLIC_URL），用于日志和文档。

#### Scenario: 本地开发地址
- **WHEN** local 模式启动
- **THEN** PUBLIC_URL 默认为 http://localhost:3000

#### Scenario: ngrok 地址
- **WHEN** ngrok 模式启动
- **THEN** PUBLIC_URL 为 ngrok 提供的 HTTPS 域名

#### Scenario: 生产域名
- **WHEN** production 模式启动
- **THEN** PUBLIC_URL 为配置的生产域名

### Requirement: 端口配置
系统 SHALL 支持独立配置 HTTP 和 HTTPS 端口。

#### Scenario: 配置 HTTP 端口
- **WHEN** 设置 PORT 环境变量
- **THEN** HTTP 服务器监听指定端口

#### Scenario: 配置 HTTPS 端口
- **WHEN** 设置 HTTPS_PORT 环境变量
- **THEN** HTTPS 服务器监听指定端口

#### Scenario: 端口默认值
- **WHEN** 未配置端口
- **THEN** HTTP 使用 3000，HTTPS 使用 3443

### Requirement: 模式切换
系统 SHALL 支持通过环境变量快速切换运行模式，无需修改代码。

#### Scenario: 切换到 ngrok 模式
- **WHEN** 设置 SERVER_MODE=ngrok 并重启服务
- **THEN** 系统使用 ngrok 模式配置

#### Scenario: 切换到生产模式
- **WHEN** 设置 SERVER_MODE=production 并重启服务
- **THEN** 系统使用生产模式配置

#### Scenario: 无效模式值
- **WHEN** SERVER_MODE 设置为无效值
- **THEN** 系统使用默认模式（local）并记录警告

### Requirement: 配置日志
系统 SHALL 在启动时记录当前使用的配置，便于调试。

#### Scenario: 记录运行模式
- **WHEN** 服务器启动
- **THEN** 日志记录当前运行模式

#### Scenario: 记录关键配置
- **WHEN** 服务器启动
- **THEN** 日志记录 HTTP/HTTPS 启用状态、端口、公开地址等关键配置

#### Scenario: 隐藏敏感信息
- **WHEN** 记录配置日志
- **THEN** 证书路径等敏感信息不完整显示或脱敏
