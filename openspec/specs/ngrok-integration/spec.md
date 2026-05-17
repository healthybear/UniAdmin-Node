# ngrok Integration Capability

## Purpose

提供 ngrok 内网穿透集成能力，支持真机测试和远程访问本地开发环境。

## Requirements

### Requirement: ngrok 启动脚本
系统 SHALL 提供 ngrok 启动脚本，简化 ngrok 的使用。

#### Scenario: 启动 ngrok 隧道
- **WHEN** 执行 ngrok 启动脚本
- **THEN** ngrok 为指定端口创建 HTTPS 隧道

#### Scenario: 检查 ngrok 安装
- **WHEN** 执行启动脚本
- **THEN** 脚本检查 ngrok 是否已安装，未安装则提示安装方法

#### Scenario: 显示隧道地址
- **WHEN** ngrok 隧道建立成功
- **THEN** 脚本显示 HTTPS 访问地址

### Requirement: ngrok 配置支持
系统 SHALL 支持 ngrok 模式的配置，包括端口和公开地址。

#### Scenario: 配置 ngrok 端口
- **WHEN** ngrok 模式启动
- **THEN** 系统使用配置的端口启动 HTTP 服务器

#### Scenario: 更新公开地址
- **WHEN** ngrok 隧道地址变化
- **THEN** 用户可以更新 PUBLIC_URL 配置

#### Scenario: 环境变量配置
- **WHEN** 使用 .env.ngrok 配置文件
- **THEN** 系统加载 ngrok 特定的配置

### Requirement: npm 脚本集成
系统 SHALL 在 package.json 中提供 ngrok 相关的 npm 脚本。

#### Scenario: 启动 ngrok
- **WHEN** 执行 npm run ngrok
- **THEN** 启动 ngrok 隧道脚本

#### Scenario: 同时启动服务器和 ngrok
- **WHEN** 执行 npm run ngrok:start
- **THEN** 同时启动 Node.js 服务器和 ngrok 隧道

#### Scenario: 仅启动服务器
- **WHEN** 执行 npm run dev:ngrok
- **THEN** 仅启动 Node.js 服务器（ngrok 模式），等待 ngrok 连接

### Requirement: ngrok 使用文档
系统 SHALL 提供详细的 ngrok 集成和使用文档。

#### Scenario: 安装指南
- **WHEN** 用户查看 ngrok 文档
- **THEN** 文档包含 ngrok 的安装步骤

#### Scenario: 使用流程
- **WHEN** 用户需要进行真机测试
- **THEN** 文档提供完整的使用流程（启动服务器、启动 ngrok、配置 uniapp）

#### Scenario: 故障排查
- **WHEN** ngrok 使用遇到问题
- **THEN** 文档提供常见问题和解决方案

### Requirement: 替代方案说明
系统 SHALL 在文档中说明 ngrok 的替代方案。

#### Scenario: cpolar 方案
- **WHEN** 用户需要国内访问速度更快的方案
- **THEN** 文档说明 cpolar 的使用方法

#### Scenario: frp 自建方案
- **WHEN** 用户有公网服务器
- **THEN** 文档说明如何使用 frp 自建内网穿透

#### Scenario: 云服务商方案
- **WHEN** 用户使用云服务器
- **THEN** 文档说明云服务商提供的内网穿透服务

### Requirement: ngrok 限制说明
系统 SHALL 在文档中明确说明 ngrok 免费版的限制。

#### Scenario: 域名变化提示
- **WHEN** 用户使用 ngrok 免费版
- **THEN** 文档说明每次重启域名会变化

#### Scenario: 流量限制说明
- **WHEN** 用户查看 ngrok 限制
- **THEN** 文档说明免费版的流量和连接数限制

#### Scenario: 付费版说明
- **WHEN** 用户需要固定域名
- **THEN** 文档说明 ngrok 付费版的功能和价格

### Requirement: uniapp 配置指导
系统 SHALL 提供 uniapp 项目中如何配置 ngrok 地址的指导。

#### Scenario: 更新 API 基础地址
- **WHEN** ngrok 隧道建立
- **THEN** 文档说明如何在 uniapp 中更新 API_BASE_URL

#### Scenario: 环境变量配置
- **WHEN** uniapp 使用环境变量
- **THEN** 文档说明如何配置 ngrok 环境

#### Scenario: 小程序域名配置
- **WHEN** 需要在小程序真机测试
- **THEN** 文档说明如何在微信开发者工具中配置 ngrok 域名
