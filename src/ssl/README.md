# SSL 证书管理

本目录用于存储 SSL/TLS 证书文件。

## 目录结构

```
src/ssl/
├── local/              # 本地开发证书
│   ├── cert.pem       # 证书文件
│   └── key.pem        # 私钥文件
└── production/         # 生产环境证书
    ├── cert.pem       # 证书文件
    ├── key.pem        # 私钥文件
    └── ca.pem         # CA 证书（可选）
```

## 证书类型

### 1. 自签名证书（Self-Signed Certificate）

**用途：** 快速测试 HTTPS 功能

**生成方法：**
```bash
# 使用项目提供的脚本
npm run cert:generate

# 或手动生成
openssl req -x509 -newkey rsa:4096 -keyout src/ssl/local/key.pem -out src/ssl/local/cert.pem -days 365 -nodes -subj "/CN=localhost"
```

**优点：**
- 无需安装工具，一条命令生成
- 适合快速测试

**缺点：**
- 浏览器会显示安全警告
- 小程序真机无法使用

### 2. mkcert 证书

**用途：** 本地开发，需要浏览器信任

**安装 mkcert：**
```bash
# 使用项目提供的脚本
npm run cert:setup-mkcert

# 或手动安装
# macOS
brew install mkcert
brew install nss # Firefox 支持

# Windows (使用 Chocolatey)
choco install mkcert

# Linux
# 参考：https://github.com/FiloSottile/mkcert#installation
```

**生成证书：**
```bash
# 安装本地 CA
mkcert -install

# 生成 localhost 证书
mkcert -key-file src/ssl/local/key.pem -cert-file src/ssl/local/cert.pem localhost 127.0.0.1 ::1
```

**优点：**
- 系统信任，无浏览器警告
- 支持多域名

**缺点：**
- 需要安装 mkcert
- 小程序真机仍不可用

### 3. Let's Encrypt 证书

**用途：** 生产环境（免费）

**生成方法：**
```bash
# 使用 certbot
sudo certbot certonly --standalone -d your-domain.com

# 证书位置
# /etc/letsencrypt/live/your-domain.com/fullchain.pem
# /etc/letsencrypt/live/your-domain.com/privkey.pem
```

**优点：**
- 免费
- 自动续期
- 所有客户端信任

**缺点：**
- 需要域名
- 需要公网访问

### 4. 商业证书

**用途：** 生产环境（付费）

**购买渠道：**
- 阿里云
- 腾讯云
- DigiCert
- GlobalSign

**优点：**
- 更长有效期（1-2 年）
- 更好的技术支持
- 支持通配符域名

## 配置说明

### 环境变量配置

在 `.env` 文件中配置：

```bash
# 启用 HTTPS
ENABLE_HTTPS=true

# HTTPS 端口
HTTPS_PORT=3443

# 证书路径（相对于项目根目录）
SSL_CERT_PATH=src/ssl/local/cert.pem
SSL_KEY_PATH=src/ssl/local/key.pem

# CA 证书（可选）
SSL_CA_PATH=src/ssl/local/ca.pem

# 私钥密码（如果私钥加密）
SSL_PASSPHRASE=your-passphrase
```

### 路径说明

- **相对路径：** 从项目根目录解析（推荐）
  ```bash
  SSL_CERT_PATH=src/ssl/local/cert.pem
  ```

- **绝对路径：** 直接使用
  ```bash
  SSL_CERT_PATH=/etc/ssl/certs/cert.pem
  ```

## 安全注意事项

⚠️ **重要：证书文件不应提交到 Git**

- 所有 `.pem`、`.key`、`.crt` 等证书文件已在 `.gitignore` 中排除
- 生产环境证书应通过安全渠道部署（环境变量、密钥管理服务）
- 私钥文件权限应设置为 `600`（仅所有者可读写）

```bash
# 设置私钥文件权限（Linux/Mac）
chmod 600 src/ssl/local/key.pem
```

## 证书验证

启动服务器时，系统会自动验证证书：

- ✅ 检查证书文件是否存在
- ✅ 检查证书格式是否有效
- ✅ 检查私钥格式是否有效
- ⚠️ 警告：使用自签名证书

如果验证失败，HTTPS 服务器不会启动，但 HTTP 服务器会继续运行。

## 故障排查

### 问题 1：证书文件不存在

**错误信息：**
```
❌ SSL 证书文件不存在: src/ssl/local/cert.pem
```

**解决方法：**
1. 检查证书路径是否正确
2. 生成证书文件（参考上面的生成方法）

### 问题 2：证书格式无效

**错误信息：**
```
❌ SSL 证书文件格式无效: src/ssl/local/cert.pem
```

**解决方法：**
1. 确保证书文件是 PEM 格式
2. 检查文件内容是否包含 `-----BEGIN CERTIFICATE-----`
3. 重新生成证书

### 问题 3：浏览器显示安全警告

**原因：** 使用自签名证书

**解决方法：**
- 开发环境：使用 mkcert 生成受信任的证书
- 真机测试：使用 ngrok 提供真实 HTTPS
- 生产环境：使用 Let's Encrypt 或商业证书

### 问题 4：小程序真机无法访问

**原因：** 小程序要求使用受信任的证书和备案域名

**解决方法：**
- 开发阶段：使用 ngrok（提供真实 HTTPS）
- 生产环境：使用备案域名 + Let's Encrypt/商业证书

## 相关文档

- [HTTPS 配置总览](../../docs/https-configuration.md)
- [开发环境配置指南](../../docs/development-https-setup.md)
- [ngrok 集成指南](../../docs/ngrok-integration-guide.md)
- [生产环境部署指南](../../docs/production-deployment.md)
- [故障排查](../../docs/troubleshooting-https.md)

## 参考资源

- [OpenSSL 文档](https://www.openssl.org/docs/)
- [mkcert GitHub](https://github.com/FiloSottile/mkcert)
- [Let's Encrypt 文档](https://letsencrypt.org/docs/)
- [Node.js HTTPS 模块](https://nodejs.org/api/https.html)
