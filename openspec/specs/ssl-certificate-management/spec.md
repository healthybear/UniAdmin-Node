# SSL Certificate Management Capability

## Purpose

提供 SSL 证书的生成、验证和管理能力，支持多种证书类型和存储方式。

## Requirements

### Requirement: 自签名证书生成
系统 SHALL 提供脚本生成自签名 SSL 证书，用于本地开发和测试。

#### Scenario: 生成新的自签名证书
- **WHEN** 执行证书生成脚本
- **THEN** 在指定目录生成 cert.pem 和 key.pem 文件

#### Scenario: 证书已存在
- **WHEN** 目标目录已存在证书文件
- **THEN** 脚本提示用户确认是否覆盖

#### Scenario: 指定证书有效期
- **WHEN** 生成证书时指定有效期（如 365 天）
- **THEN** 生成的证书有效期符合指定天数

### Requirement: mkcert 集成
系统 SHALL 提供 mkcert 安装和配置脚本，生成本地信任的证书。

#### Scenario: 安装 mkcert
- **WHEN** 执行 mkcert 安装脚本
- **THEN** 根据操作系统自动安装 mkcert 工具

#### Scenario: 生成 mkcert 证书
- **WHEN** 执行 mkcert 证书生成命令
- **THEN** 生成 localhost 证书并自动安装到系统信任存储

#### Scenario: 移动端证书导出
- **WHEN** 需要在移动设备上信任证书
- **THEN** 脚本提示 CA 证书位置和安装步骤

### Requirement: 证书文件验证
系统 SHALL 验证证书文件的有效性，包括格式、有效期和匹配性。

#### Scenario: 验证证书格式
- **WHEN** 读取证书文件
- **THEN** 检查文件是否为有效的 PEM 格式

#### Scenario: 验证证书和私钥匹配
- **WHEN** 加载证书和私钥
- **THEN** 验证两者是否匹配，不匹配则报错

#### Scenario: 检查证书有效期
- **WHEN** 验证证书
- **THEN** 检查证书是否在有效期内，过期则发出警告

### Requirement: 证书路径配置
系统 SHALL 支持通过配置指定证书文件路径，支持相对路径和绝对路径。

#### Scenario: 使用相对路径
- **WHEN** 配置使用相对路径（如 src/ssl/local/cert.pem）
- **THEN** 系统从项目根目录解析路径

#### Scenario: 使用绝对路径
- **WHEN** 配置使用绝对路径（如 /etc/ssl/certs/cert.pem）
- **THEN** 系统直接使用该路径

#### Scenario: 路径不存在
- **WHEN** 配置的证书路径不存在
- **THEN** 系统记录错误并提供清晰的错误信息

### Requirement: 证书存储目录结构
系统 SHALL 定义清晰的证书存储目录结构，区分本地和生产环境。

#### Scenario: 本地证书存储
- **WHEN** 生成本地开发证书
- **THEN** 证书存储在 src/ssl/local/ 目录

#### Scenario: 生产证书存储
- **WHEN** 配置生产环境证书
- **THEN** 证书路径指向 src/ssl/production/ 或系统目录

#### Scenario: 证书文件不提交到 Git
- **WHEN** 证书文件生成
- **THEN** .gitignore 确保证书文件不被提交到版本控制

### Requirement: 证书类型标识
系统 SHALL 支持标识证书类型，用于日志记录和调试。

#### Scenario: 记录证书类型
- **WHEN** HTTPS 服务器启动
- **THEN** 日志中记录使用的证书类型（self-signed、mkcert、letsencrypt、commercial）

#### Scenario: 自动检测证书类型
- **WHEN** 加载证书文件
- **THEN** 系统尝试自动检测证书类型（可选）

### Requirement: 证书生成文档
系统 SHALL 提供详细的证书生成和管理文档。

#### Scenario: 查看证书生成说明
- **WHEN** 用户查看 src/ssl/README.md
- **THEN** 文档包含各种证书类型的生成步骤

#### Scenario: 故障排查指南
- **WHEN** 证书配置出现问题
- **THEN** 文档提供常见问题和解决方案
