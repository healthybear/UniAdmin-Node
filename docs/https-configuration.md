# HTTPS 配置总览

本文档介绍 uni-admin-node 项目的 HTTPS 配置系统，帮助你在不同场景下正确配置和使用 HTTPS。

## 目录

- [配置系统概述](#配置系统概述)
- [三种运行模式](#三种运行模式)
- [快速开始](#快速开始)
- [详细文档](#详细文档)
- [常见问题](#常见问题)

## 配置系统概述

本项目支持灵活的 HTTP/HTTPS 配置，可以根据不同的开发和部署场景选择合适的运行模式。

### 核心特性

- **双协议支持**：可同时启用 HTTP 和 HTTPS
- **多种证书方案**：支持自签名证书、mkcert、Let's Encrypt
- **环境隔离**：通过环境变量管理不同环境的配置
- **开发友好**：提供自动化脚本简化证书生成和配置

### 配置文件

- `.env` - 默认配置
- `.env.development` - 开发环境配置
- `.env.ngrok` - ngrok 真机测试配置
- `.env.production` - 生产环境配置（不提交到版本控制）

## 三种运行模式

### 1. Local 模式（本地开发）

**适用场景**：日常开发、本地测试

**特点**：
- 可选择 HTTP 或 HTTPS
- HTTPS 使用自签名证书或 mkcert
- 浏览器可能显示安全警告（自签名证书）
- 不适合小程序真机测试

**配置**：
```bash
SERVER_MODE=local
ENABLE_HTTP=true
ENABLE_HTTPS=false  # 或 true
```

### 2. Ngrok 模式（真机测试）

**适用场景**：小程序真机测试、外网访问

**特点**：
- 通过 ngrok 内网穿透提供公网访问
- 自动获得 HTTPS 支持（ngrok 提供）
- 域名每次启动会变化（免费版）
- 需要配置小程序服务器域名

**配置**：
```bash
SERVER_MODE=ngrok
ENABLE_HTTPS=false  # Node.js 使用 HTTP，ngrok 提供 HTTPS
```

### 3. Production 模式（生产部署）

**适用场景**：生产环境部署

**特点**：
- 使用 Nginx 反向代理处理 HTTPS
- Let's Encrypt 免费证书
- 自动证书续期
- 高性能、高安全性

**配置**：
```bash
SERVER_MODE=production
ENABLE_HTTP=true
ENABLE_HTTPS=false  # Nginx 处理 HTTPS
```

## 快速开始

### 场景 1：本地开发（HTTP）

最简单的方式，适合日常开发：

```bash
# 1. 使用默认配置
npm run dev

# 服务运行在 http://localhost:3000
```

### 场景 2：本地开发（HTTPS - 自签名证书）

需要测试 HTTPS 功能时：

```bash
# 1. 生成自签名证书
npm run cert:generate

# 2. 启用 HTTPS
# 在 .env 中设置：
# ENABLE_HTTPS=true

# 3. 启动服务
npm run dev:https

# 服务运行在 https://localhost:3443
# 注意：浏览器会显示安全警告，点击"继续访问"即可
```

### 场景 3：本地开发（HTTPS - mkcert）

需要浏览器信任的证书时：

```bash
# 1. 安装 mkcert 并生成证书
npm run cert:setup-mkcert

# 2. 启用 HTTPS
# 在 .env 中设置：
# ENABLE_HTTPS=true

# 3. 启动服务
npm run dev:https

# 服务运行在 https://localhost:3443
# 浏览器完全信任，无安全警告
```

### 场景 4：小程序真机测试（ngrok）

需要在真机上测试小程序时：

```bash
# 1. 启动 ngrok（在第一个终端）
npm run ngrok

# 2. 复制 ngrok 提供的 HTTPS URL
# 例如：https://abc123.ngrok.io

# 3. 更新 .env.ngrok 中的 PUBLIC_URL
# PUBLIC_URL=https://abc123.ngrok.io

# 4. 启动服务（在第二个终端）
npm run dev:ngrok

# 5. 在小程序后台配置服务器域名
# 开发设置 -> 服务器域名 -> 添加 https://abc123.ngrok.io
```

### 场景 5：生产部署

生产环境推荐使用 Nginx 反向代理：

```bash
# 1. 配置 Nginx（参考 production-deployment.md）
# 2. 配置 Let's Encrypt 证书
# 3. Node.js 使用 HTTP 模式
# 4. Nginx 处理 HTTPS 并转发到 Node.js
```

## 详细文档

根据你的使用场景，查看对应的详细文档：

### 开发环境

- [开发环境 HTTPS 配置指南](./development-https-setup.md)
  - 自签名证书生成和使用
  - mkcert 安装和配置
  - 本地 HTTPS 测试
  - 证书管理

### 真机测试

- [ngrok 集成指南](./ngrok-integration-guide.md)
  - ngrok 安装和配置
  - 启动和使用流程
  - 小程序配置方法
  - 替代方案（cpolar、frp）

### 生产部署

- [生产环境部署指南](./production-deployment.md)
  - Nginx 反向代理配置
  - Let's Encrypt 证书申请和续期
  - 安全最佳实践
  - 性能优化
  - 监控和维护

### 故障排查

- [HTTPS 故障排查指南](./troubleshooting-https.md)
  - 常见错误和解决方案
  - 证书问题诊断
  - 端口冲突处理
  - 浏览器警告处理

## 常见问题

### Q1: 应该选择哪种 HTTPS 方案？

**开发环境**：
- 简单测试：自签名证书（`npm run cert:generate`）
- 无警告体验：mkcert（`npm run cert:setup-mkcert`）

**真机测试**：
- 小程序测试：ngrok（`npm run ngrok`）

**生产环境**：
- 正式部署：Nginx + Let's Encrypt

### Q2: 为什么浏览器显示"不安全"？

自签名证书不被浏览器信任，这是正常现象。解决方案：
- 开发环境：使用 mkcert 生成受信任的证书
- 生产环境：使用 Let's Encrypt 等 CA 签发的证书

### Q3: 小程序真机测试为什么不能用自签名证书？

小程序要求使用受信任的 CA 签发的证书，自签名证书会被拒绝。解决方案：
- 使用 ngrok 等内网穿透工具（自带 HTTPS）
- 使用真实域名和 Let's Encrypt 证书

### Q4: 可以同时启用 HTTP 和 HTTPS 吗？

可以。在 `.env` 中设置：
```bash
ENABLE_HTTP=true
ENABLE_HTTPS=true
```

服务会同时监听两个端口：
- HTTP: `http://localhost:3000`
- HTTPS: `https://localhost:3443`

### Q5: 生产环境应该让 Node.js 直接处理 HTTPS 吗？

不推荐。最佳实践是：
- Node.js 使用 HTTP 模式
- Nginx 处理 HTTPS 并反向代理到 Node.js
- 优点：性能更好、配置更灵活、证书管理更方便

### Q6: ngrok 免费版有什么限制？

- 每次启动域名会变化
- 连接数和带宽有限制
- 会话超时限制
- 需要重新配置小程序服务器域名

付费版可以获得固定域名和更高的配额。

### Q7: 证书文件应该提交到版本控制吗？

- **开发证书**（`src/ssl/local/`）：可以提交，方便团队共享
- **生产证书**（`src/ssl/production/`）：**绝对不要提交**，包含敏感信息

确保 `.gitignore` 包含：
```
src/ssl/production/
*.key
*.pem
```

### Q8: 如何更新证书？

**开发证书**：
```bash
# 重新生成即可
npm run cert:generate
# 或
npm run cert:setup-mkcert
```

**生产证书**：
```bash
# Let's Encrypt 自动续期
sudo certbot renew

# 手动续期
sudo certbot renew --force-renewal
```

## 环境变量参考

### 基础配置

```bash
# 服务器运行模式
SERVER_MODE=local          # local | ngrok | production

# HTTP 配置
ENABLE_HTTP=true           # 是否启用 HTTP
PORT=3000                  # HTTP 端口

# HTTPS 配置
ENABLE_HTTPS=false         # 是否启用 HTTPS
HTTPS_PORT=3443            # HTTPS 端口

# 公开访问地址
PUBLIC_URL=http://localhost:3000
```

### SSL 证书配置

```bash
# 证书文件路径（相对于项目根目录）
SSL_CERT_PATH=src/ssl/local/cert.pem
SSL_KEY_PATH=src/ssl/local/key.pem

# 可选配置
SSL_CA_PATH=src/ssl/local/ca.pem      # CA 证书
SSL_PASSPHRASE=                        # 私钥密码
```

## NPM 脚本参考

```bash
# 证书管理
npm run cert:generate        # 生成自签名证书
npm run cert:setup-mkcert    # 安装 mkcert 并生成证书

# 开发服务
npm run dev                  # 启动开发服务（HTTP）
npm run dev:https            # 启动开发服务（HTTPS）
npm run dev:ngrok            # 启动开发服务（ngrok 模式）

# ngrok
npm run ngrok                # 启动 ngrok 内网穿透

# 生产部署
npm run build                # 构建生产代码
npm start                    # 启动生产服务
```

## 安全建议

1. **开发环境**：
   - 使用自签名证书或 mkcert
   - 不要在生产环境使用开发证书

2. **真机测试**：
   - ngrok 链接不要公开分享
   - 测试完成后及时停止 ngrok

3. **生产环境**：
   - 使用受信任的 CA 证书（Let's Encrypt）
   - 定期更新证书
   - 启用 HSTS、CSP 等安全头
   - 使用强加密套件
   - 定期安全审计

4. **证书管理**：
   - 生产证书不要提交到版本控制
   - 私钥文件权限设置为 600
   - 定期备份证书文件
   - 证书过期前及时续期

## 下一步

- 开发环境配置：阅读 [开发环境 HTTPS 配置指南](./development-https-setup.md)
- 真机测试：阅读 [ngrok 集成指南](./ngrok-integration-guide.md)
- 生产部署：阅读 [生产环境部署指南](./production-deployment.md)
- 遇到问题：查看 [HTTPS 故障排查指南](./troubleshooting-https.md)

## 相关资源

- [mkcert GitHub](https://github.com/FiloSottile/mkcert)
- [ngrok 官网](https://ngrok.com/)
- [Let's Encrypt 官网](https://letsencrypt.org/)
- [Nginx 官方文档](https://nginx.org/en/docs/)
- [Node.js HTTPS 文档](https://nodejs.org/api/https.html)
