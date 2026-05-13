# 开发环境 HTTPS 配置指南

本文档详细介绍如何在开发环境中配置和使用 HTTPS，包括自签名证书和 mkcert 两种方案。

## 目录

- [方案对比](#方案对比)
- [方案一：自签名证书](#方案一自签名证书)
- [方案二：mkcert（推荐）](#方案二mkcert推荐)
- [配置和使用](#配置和使用)
- [证书管理](#证书管理)
- [常见问题](#常见问题)

## 方案对比

| 特性 | 自签名证书 | mkcert |
|------|-----------|--------|
| 安装难度 | 简单（系统自带 openssl） | 需要安装 mkcert |
| 浏览器信任 | ❌ 不信任，显示警告 | ✅ 完全信任，无警告 |
| 配置复杂度 | 简单 | 简单 |
| 适用场景 | 快速测试 | 日常开发 |
| 移动设备 | ❌ 不支持 | ⚠️ 需手动安装 CA |
| 小程序真机 | ❌ 不支持 | ❌ 不支持 |

**推荐选择**：
- **快速测试**：使用自签名证书
- **日常开发**：使用 mkcert（更好的开发体验）
- **小程序真机测试**：使用 ngrok（参考 [ngrok 集成指南](./ngrok-integration-guide.md)）

## 方案一：自签名证书

自签名证书是最简单的 HTTPS 方案，适合快速测试和临时使用。

### 1.1 生成证书

项目提供了自动化脚本，一键生成自签名证书：

```bash
npm run cert:generate
```

这个命令会：
1. 检查 openssl 是否安装
2. 在 `src/ssl/local/` 目录生成证书文件
3. 生成 4096 位 RSA 密钥
4. 证书有效期 365 天
5. 支持 localhost、127.0.0.1 等域名

### 1.2 手动生成（可选）

如果需要自定义配置，可以手动生成：

```bash
# 创建证书目录
mkdir -p src/ssl/local

# 生成证书和私钥
openssl req -x509 \
  -newkey rsa:4096 \
  -keyout src/ssl/local/key.pem \
  -out src/ssl/local/cert.pem \
  -days 365 \
  -nodes \
  -subj "/C=CN/ST=Guangdong/L=Shenzhen/O=Development/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1,IP:0.0.0.0"
```

参数说明：
- `-x509`：生成自签名证书
- `-newkey rsa:4096`：生成 4096 位 RSA 密钥
- `-days 365`：证书有效期 365 天
- `-nodes`：不加密私钥（开发环境）
- `-subj`：证书主题信息
- `-addext`：添加 SAN（Subject Alternative Name）

### 1.3 查看证书信息

```bash
# 查看证书详细信息
openssl x509 -in src/ssl/local/cert.pem -text -noout

# 查看证书有效期
openssl x509 -in src/ssl/local/cert.pem -noout -dates

# 查看证书主题
openssl x509 -in src/ssl/local/cert.pem -noout -subject
```

### 1.4 配置环境变量

在 `.env` 文件中添加：

```bash
# 启用 HTTPS
ENABLE_HTTPS=true
HTTPS_PORT=3443

# 证书路径
SSL_CERT_PATH=src/ssl/local/cert.pem
SSL_KEY_PATH=src/ssl/local/key.pem
```

### 1.5 启动服务

```bash
npm run dev:https
```

服务启动后访问：`https://localhost:3443`

### 1.6 处理浏览器警告

浏览器会显示"您的连接不是私密连接"警告，这是正常现象。

**Chrome/Edge**：
1. 点击"高级"
2. 点击"继续前往 localhost（不安全）"

**Firefox**：
1. 点击"高级"
2. 点击"接受风险并继续"

**Safari**：
1. 点击"显示详细信息"
2. 点击"访问此网站"

### 1.7 优缺点

**优点**：
- 无需安装额外工具
- 生成速度快
- 适合快速测试

**缺点**：
- 浏览器显示安全警告
- 每次访问都需要确认
- 不适合长期开发使用
- 移动设备和小程序无法使用

## 方案二：mkcert（推荐）

mkcert 是一个零配置的本地 CA 工具，可以生成浏览器完全信任的证书。

### 2.1 安装 mkcert

项目提供了自动化安装脚本：

```bash
npm run cert:setup-mkcert
```

这个脚本会：
1. 检查 mkcert 是否已安装
2. 提示安装方法（如果未安装）
3. 安装本地 CA
4. 生成 localhost 证书

### 2.2 手动安装（可选）

如果自动安装失败，可以手动安装：

**macOS**：
```bash
brew install mkcert
brew install nss  # 如果使用 Firefox
```

**Windows（Chocolatey）**：
```bash
choco install mkcert
```

**Windows（Scoop）**：
```bash
scoop bucket add extras
scoop install mkcert
```

**Linux（Ubuntu/Debian）**：
```bash
sudo apt install libnss3-tools
curl -JLO "https://dl.filippo.io/mkcert/latest?for=linux/amd64"
chmod +x mkcert-v*-linux-amd64
sudo mv mkcert-v*-linux-amd64 /usr/local/bin/mkcert
```

**Linux（Arch）**：
```bash
sudo pacman -S mkcert
```

### 2.3 配置 mkcert

安装后需要安装本地 CA：

```bash
mkcert -install
```

这会在系统中安装一个本地 CA，浏览器会自动信任由它签发的证书。

### 2.4 生成证书

```bash
# 使用项目脚本（推荐）
npm run cert:setup-mkcert

# 或手动生成
mkdir -p src/ssl/local
mkcert -key-file src/ssl/local/key.pem \
       -cert-file src/ssl/local/cert.pem \
       localhost 127.0.0.1 ::1
```

### 2.5 配置环境变量

在 `.env` 文件中添加：

```bash
# 启用 HTTPS
ENABLE_HTTPS=true
HTTPS_PORT=3443

# 证书路径
SSL_CERT_PATH=src/ssl/local/cert.pem
SSL_KEY_PATH=src/ssl/local/key.pem
```

### 2.6 启动服务

```bash
npm run dev:https
```

服务启动后访问：`https://localhost:3443`

浏览器会显示绿色锁图标，完全信任该证书，无任何警告。

### 2.7 移动设备配置

如果需要在移动设备上测试：

1. **查找 CA 证书位置**：
```bash
mkcert -CAROOT
```

2. **传输证书到移动设备**：
   - 将 `rootCA.pem` 文件传输到手机
   - 可以通过邮件、云盘、AirDrop 等方式

3. **安装证书**：

**iOS**：
- 打开 `rootCA.pem` 文件
- 按照提示安装描述文件
- 前往"设置" > "通用" > "关于本机" > "证书信任设置"
- 启用对该根证书的完全信任

**Android**：
- 前往"设置" > "安全" > "加密与凭据" > "从存储设备安装"
- 选择 `rootCA.pem` 文件
- 设置证书名称并安装

**注意**：即使在移动设备上安装了 CA 证书，小程序仍然无法使用，因为小程序要求使用公网可访问的域名和受信任的 CA 证书。

### 2.8 优缺点

**优点**：
- 浏览器完全信任，无警告
- 开发体验好
- 支持多个域名和 IP
- 可以在移动设备上使用（需手动安装 CA）

**缺点**：
- 需要安装额外工具
- 首次配置稍复杂
- 小程序真机仍不支持

## 配置和使用

### 3.1 环境变量配置

完整的 HTTPS 配置选项：

```bash
# 服务器模式
SERVER_MODE=local

# HTTP 配置
ENABLE_HTTP=true
PORT=3000

# HTTPS 配置
ENABLE_HTTPS=true
HTTPS_PORT=3443

# SSL 证书路径
SSL_CERT_PATH=src/ssl/local/cert.pem
SSL_KEY_PATH=src/ssl/local/key.pem

# 可选：CA 证书（用于客户端证书验证）
# SSL_CA_PATH=src/ssl/local/ca.pem

# 可选：私钥密码（如果私钥加密）
# SSL_PASSPHRASE=your-passphrase

# 公开访问地址
PUBLIC_URL=https://localhost:3443
```

### 3.2 启动服务

```bash
# 方式 1：使用 npm 脚本
npm run dev:https

# 方式 2：设置环境变量
ENABLE_HTTPS=true npm run dev

# 方式 3：修改 .env 文件后直接启动
npm run dev
```

### 3.3 同时启用 HTTP 和 HTTPS

可以同时启用两个协议：

```bash
ENABLE_HTTP=true
ENABLE_HTTPS=true
```

服务会监听两个端口：
- HTTP: `http://localhost:3000`
- HTTPS: `https://localhost:3443`

### 3.4 验证配置

启动服务后，检查日志输出：

```
[INFO] HTTP server listening on http://localhost:3000
[INFO] HTTPS server listening on https://localhost:3443
[INFO] SSL certificate loaded: src/ssl/local/cert.pem
[INFO] SSL key loaded: src/ssl/local/key.pem
```

访问 HTTPS 地址，检查：
- 浏览器地址栏是否显示锁图标
- 是否有安全警告
- 证书信息是否正确

## 证书管理

### 4.1 证书目录结构

```
src/ssl/
├── local/              # 开发环境证书
│   ├── cert.pem       # 证书文件
│   ├── key.pem        # 私钥文件
│   └── .gitignore     # 忽略敏感文件
└── production/         # 生产环境证书（不提交）
    ├── cert.pem
    ├── key.pem
    └── ca.pem
```

### 4.2 证书有效期

查看证书有效期：

```bash
openssl x509 -in src/ssl/local/cert.pem -noout -dates
```

输出示例：
```
notBefore=May 13 00:00:00 2026 GMT
notAfter=May 13 00:00:00 2027 GMT
```

### 4.3 更新证书

证书过期或需要更新时：

**自签名证书**：
```bash
npm run cert:generate
```

**mkcert 证书**：
```bash
npm run cert:setup-mkcert
```

脚本会提示是否覆盖现有证书。

### 4.4 证书备份

建议定期备份证书文件：

```bash
# 备份开发证书
tar -czf ssl-backup-$(date +%Y%m%d).tar.gz src/ssl/local/

# 恢复备份
tar -xzf ssl-backup-20260513.tar.gz
```

### 4.5 证书权限

Linux/macOS 上建议设置私钥文件权限：

```bash
chmod 600 src/ssl/local/key.pem
```

这样只有文件所有者可以读写私钥。

### 4.6 版本控制

`.gitignore` 配置：

```gitignore
# 生产环境证书（绝对不要提交）
src/ssl/production/

# 私钥文件（可选，开发证书可以提交）
# src/ssl/local/*.key
# src/ssl/local/*.pem
```

**建议**：
- 开发证书可以提交，方便团队共享
- 生产证书绝对不要提交
- 如果团队成员各自生成证书，可以忽略所有证书文件

## 常见问题

### Q1: 生成证书时提示"openssl: command not found"

**原因**：系统未安装 OpenSSL。

**解决方案**：

**macOS**：
```bash
brew install openssl
```

**Windows**：
1. 下载 OpenSSL：https://slproweb.com/products/Win32OpenSSL.html
2. 安装并添加到 PATH

**Linux**：
```bash
# Ubuntu/Debian
sudo apt-get install openssl

# CentOS/RHEL
sudo yum install openssl
```

### Q2: mkcert 安装失败

**macOS**：
```bash
# 更新 Homebrew
brew update

# 重新安装
brew install mkcert
```

**Windows**：
- 确保以管理员身份运行命令
- 检查防火墙和杀毒软件设置

**Linux**：
- 检查网络连接
- 尝试手动下载并安装

### Q3: 浏览器仍然显示警告（mkcert）

**可能原因**：
1. 未运行 `mkcert -install`
2. 浏览器缓存问题
3. 证书域名不匹配

**解决方案**：

```bash
# 1. 重新安装 CA
mkcert -install

# 2. 重新生成证书
npm run cert:setup-mkcert

# 3. 清除浏览器缓存
# Chrome: chrome://settings/clearBrowserData
# Firefox: about:preferences#privacy

# 4. 重启浏览器
```

### Q4: 启动服务时提示"证书文件不存在"

**原因**：证书文件路径配置错误或文件未生成。

**解决方案**：

```bash
# 1. 检查证书文件是否存在
ls -la src/ssl/local/

# 2. 如果不存在，生成证书
npm run cert:generate

# 3. 检查 .env 配置
cat .env | grep SSL_

# 4. 确保路径正确（相对于项目根目录）
SSL_CERT_PATH=src/ssl/local/cert.pem
SSL_KEY_PATH=src/ssl/local/key.pem
```

### Q5: 端口被占用

**错误信息**：
```
Error: listen EADDRINUSE: address already in use :::3443
```

**解决方案**：

```bash
# 查找占用端口的进程
# macOS/Linux
lsof -i :3443

# Windows
netstat -ano | findstr :3443

# 终止进程
# macOS/Linux
kill -9 <PID>

# Windows
taskkill /PID <PID> /F

# 或者使用其他端口
HTTPS_PORT=3444 npm run dev:https
```

### Q6: 证书过期

**错误信息**：
```
Error: certificate has expired
```

**解决方案**：

```bash
# 重新生成证书
npm run cert:generate

# 或
npm run cert:setup-mkcert

# 重启服务
npm run dev:https
```

### Q7: 移动设备无法访问

**可能原因**：
1. 设备和电脑不在同一网络
2. 防火墙阻止访问
3. 证书不受信任

**解决方案**：

```bash
# 1. 确保在同一网络
# 查看电脑 IP
# macOS/Linux
ifconfig | grep "inet "
# Windows
ipconfig

# 2. 使用电脑 IP 访问
# 例如：https://192.168.1.100:3443

# 3. 关闭防火墙（临时）
# macOS
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --setglobalstate off

# Windows
# 控制面板 > 系统和安全 > Windows Defender 防火墙 > 关闭

# 4. 在移动设备上安装 CA 证书（mkcert）
mkcert -CAROOT
# 将 rootCA.pem 传输到移动设备并安装
```

### Q8: 小程序真机测试失败

**原因**：小程序要求使用公网可访问的域名和受信任的 CA 证书。

**解决方案**：
- 使用 ngrok 等内网穿透工具
- 参考 [ngrok 集成指南](./ngrok-integration-guide.md)

### Q9: 证书域名不匹配

**错误信息**：
```
Error: Hostname/IP does not match certificate's altnames
```

**解决方案**：

重新生成证书，包含所需的域名：

```bash
# 自签名证书（修改脚本中的 -addext 参数）
# 或手动生成
openssl req -x509 \
  -newkey rsa:4096 \
  -keyout src/ssl/local/key.pem \
  -out src/ssl/local/cert.pem \
  -days 365 \
  -nodes \
  -subj "/C=CN/ST=Guangdong/L=Shenzhen/O=Development/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,DNS:*.localhost,DNS:myapp.local,IP:127.0.0.1,IP:192.168.1.100"

# mkcert
mkcert -key-file src/ssl/local/key.pem \
       -cert-file src/ssl/local/cert.pem \
       localhost 127.0.0.1 ::1 myapp.local 192.168.1.100
```

### Q10: 私钥权限错误

**错误信息**：
```
Error: bad permissions on private key file
```

**解决方案**：

```bash
# 设置正确的权限
chmod 600 src/ssl/local/key.pem

# 检查权限
ls -l src/ssl/local/key.pem
# 应该显示：-rw------- 1 user group ...
```

## 最佳实践

1. **日常开发使用 mkcert**：提供最好的开发体验
2. **快速测试使用自签名证书**：无需安装额外工具
3. **定期更新证书**：避免证书过期
4. **不要提交生产证书**：确保 `.gitignore` 配置正确
5. **使用强密钥**：至少 2048 位 RSA，推荐 4096 位
6. **设置私钥权限**：Linux/macOS 上设置为 600
7. **备份证书文件**：定期备份重要证书
8. **小程序测试使用 ngrok**：不要浪费时间在本地证书上

## 下一步

- 需要小程序真机测试：阅读 [ngrok 集成指南](./ngrok-integration-guide.md)
- 准备生产部署：阅读 [生产环境部署指南](./production-deployment.md)
- 遇到问题：查看 [HTTPS 故障排查指南](./troubleshooting-https.md)
- 返回总览：[HTTPS 配置总览](./https-configuration.md)
