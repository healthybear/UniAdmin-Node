## Why

项目需要支持 HTTPS 以满足微信小程序和高德地图等第三方服务的要求。当前仅支持 HTTP，无法进行小程序真机测试和使用需要 HTTPS 的第三方 API。同时需要支持本地开发、真机测试和生产部署等多种场景，要求配置灵活可切换。

## What Changes

- 添加模块化的 HTTPS 配置系统，支持多种运行模式（本地开发、ngrok 测试、生产部署）
- 实现本地 HTTPS 服务器（支持自签名证书和 mkcert）
- 集成 ngrok 内网穿透方案，用于小程序真机测试
- 创建证书生成和管理脚本
- 添加环境配置文件，支持快速切换不同模式
- 编写完整的 HTTPS 配置文档和使用指南
- 保持向后兼容，默认行为不变（HTTP）

## Capabilities

### New Capabilities
- `https-server`: HTTPS 服务器配置和启动，支持多种证书类型（自签名、mkcert、Let's Encrypt、商业证书）
- `ssl-certificate-management`: SSL 证书的生成、验证和管理
- `multi-mode-configuration`: 多运行模式配置系统（local、ngrok、production），支持灵活切换
- `ngrok-integration`: ngrok 内网穿透集成，用于真机测试
- `https-documentation`: HTTPS 配置和使用的完整文档

### Modified Capabilities
<!-- 无现有能力需要修改 -->

## Impact

**代码影响：**
- `src/server.ts` - 修改服务器启动逻辑，支持 HTTP/HTTPS 双模式
- `src/config/` - 新增 SSL 和服务器配置模块
- `src/server/` - 新增服务器模块目录（HTTP/HTTPS 分离）

**新增文件：**
- `src/ssl/` - SSL 证书存储目录
- `scripts/` - 证书生成和 ngrok 启动脚本
- `docs/` - HTTPS 配置相关文档（5 个文档文件）

**配置影响：**
- `.env` - 新增 HTTPS 相关环境变量
- `.env.development` / `.env.ngrok` - 新增环境特定配置
- `package.json` - 新增脚本命令

**依赖影响：**
- 无新增 npm 依赖（使用 Node.js 原生 https 模块）
- 可选工具依赖：mkcert（本地证书）、ngrok（真机测试）

**部署影响：**
- 开发环境：无影响，默认仍使用 HTTP
- 生产环境：建议使用 Nginx 反向代理处理 HTTPS（Node.js 保持 HTTP）

**向后兼容：**
- 完全向后兼容，默认行为不变
- HTTPS 是可选功能，通过环境变量启用
