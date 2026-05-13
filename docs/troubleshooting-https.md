# HTTPS 故障排查指南

本文档提供 HTTPS 配置和使用过程中常见问题的诊断和解决方案。

## 目录

- [证书问题](#证书问题)
- [连接问题](#连接问题)
- [浏览器警告](#浏览器警告)
- [端口冲突](#端口冲突)
- [Nginx 问题](#nginx-问题)
- [小程序问题](#小程序问题)
- [性能问题](#性能问题)
- [诊断工具](#诊断工具)

## 证书问题

### 问题 1: 证书文件不存在

**错误信息**：
```
Error: ENOENT: no such file or directory, open 'src/ssl/local/cert.pem'
```

**原因**：证书文件未生成或路径配置错误。

**解决方案**：

```bash
# 1. 检查证书文件是否存在
ls -la src/ssl/local/

# 2. 如果不存在，生成证书
npm run cert:generate
# 或
npm run cert:setup-mkcert

# 3. 检查 .env 配置
cat .env | grep SSL_

# 4. 确保路径正确（相对于项目根目录）
SSL_CERT_PATH=src/ssl/local/cert.pem
SSL_KEY_PATH=src/ssl/local/key.pem

# 5. 如果使用绝对路径，确保路径完整
SSL_CERT_PATH=/home/user/project/src/ssl/local/cert.pem
```

### 问题 2: 证书已过期

**错误信息**：
```
Error: certificate has expired
```

**原因**：证书超过有效期。

**解决方案**：

```bash
# 1. 查看证书有效期
openssl x509 -in src/ssl/local/cert.pem -noout -dates

# 2. 重新生成证书
npm run cert:generate

# 3. 或使用 mkcert
npm run cert:setup-mkcert

# 4. 重启服务
npm run dev:https

# 5. 生产环境（Let's Encrypt）
sudo certbot renew
sudo systemctl reload nginx
```

### 问题 3: 证书域名不匹配

**错误信息**：
```
Error: Hostname/IP does not match certificate's altnames
Host: 192.168.1.100. is not in the cert's altnames
```

**原因**：访问的域名/IP 不在证书的 SAN（Subject Alternative Name）列表中。

**解决方案**：

```bash
# 1. 查看证书支持的域名
openssl x509 -in src/ssl/local/cert.pem -noout -text | grep -A1 "Subject Alternative Name"

# 2. 重新生成证书，包含所需的域名/IP
# 自签名证书
openssl req -x509 \
  -newkey rsa:4096 \
  -keyout src/ssl/local/key.pem \
  -out src/ssl/local/cert.pem \
  -days 365 \
  -nodes \
  -subj "/C=CN/ST=Guangdong/L=Shenzhen/O=Development/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1,IP:192.168.1.100"

# 3. 或使用 mkcert
mkcert -key-file src/ssl/local/key.pem \
       -cert-file src/ssl/local/cert.pem \
       localhost 127.0.0.1 ::1 192.168.1.100

# 4. 重启服务
npm run dev:https
```

### 问题 4: 私钥权限错误

**错误信息**：
```
Error: bad permissions on private key file
```

**原因**：私钥文件权限过于宽松（Linux/macOS）。

**解决方案**：

```bash
# 设置正确的权限（仅所有者可读写）
chmod 600 src/ssl/local/key.pem

# 检查权限
ls -l src/ssl/local/key.pem
# 应该显示：-rw------- 1 user group ...

# 如果是生产环境
chmod 600 src/ssl/production/key.pem
```

### 问题 5: 私钥和证书不匹配

**错误信息**：
```
Error: key values mismatch
```

**原因**：证书和私钥不是一对。

**解决方案**：

```bash
# 1. 验证证书和私钥是否匹配
# 证书的 modulus
openssl x509 -noout -modulus -in src/ssl/local/cert.pem | openssl md5

# 私钥的 modulus
openssl rsa -noout -modulus -in src/ssl/local/key.pem | openssl md5

# 两个 MD5 值应该相同

# 2. 如果不匹配，重新生成证书
npm run cert:generate
```

### 问题 6: 证书链不完整

**错误信息**：
```
Error: unable to verify the first certificate
```

**原因**：缺少中间证书（通常在生产环境）。

**解决方案**：

```bash
# 1. 检查证书链
openssl s_client -connect api.yourdomain.com:443 -showcerts

# 2. Let's Encrypt 使用 fullchain.pem
# Nginx 配置
ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;

# 3. 如果手动配置，确保包含完整证书链
# 证书顺序：服务器证书 -> 中间证书 -> 根证书
cat server.crt intermediate.crt root.crt > fullchain.pem
```

## 连接问题

### 问题 7: 无法连接到服务器

**错误信息**：
```
Error: connect ECONNREFUSED 127.0.0.1:3443
```

**原因**：服务未启动或端口配置错误。

**解决方案**：

```bash
# 1. 检查服务是否运行
ps aux | grep node

# 2. 检查端口是否监听
netstat -tlnp | grep 3443
# 或
lsof -i :3443

# 3. 检查 .env 配置
cat .env | grep HTTPS_PORT

# 4. 启动服务
npm run dev:https

# 5. 查看启动日志
# 应该看到：HTTPS server listening on https://localhost:3443
```

### 问题 8: 连接超时

**错误信息**：
```
Error: connect ETIMEDOUT
```

**原因**：防火墙阻止、网络问题或服务器未响应。

**解决方案**：

```bash
# 1. 检查防火墙（Linux）
sudo ufw status
sudo ufw allow 3443/tcp

# 2. 检查防火墙（macOS）
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate

# 3. 检查服务器是否响应
curl -v https://localhost:3443/api/health

# 4. 检查 Nginx 配置（生产环境）
sudo nginx -t
sudo systemctl status nginx

# 5. 查看错误日志
tail -f logs/error.log
```

### 问题 9: SSL 握手失败

**错误信息**：
```
Error: SSL routines:ssl3_get_server_certificate:certificate verify failed
```

**原因**：证书验证失败。

**解决方案**：

```bash
# 1. 开发环境：使用 mkcert 生成受信任的证书
npm run cert:setup-mkcert

# 2. 或在代码中禁用证书验证（仅开发环境）
# Node.js
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

# curl
curl -k https://localhost:3443/api/health

# 3. 生产环境：使用 Let's Encrypt 证书
sudo certbot --nginx -d api.yourdomain.com

# 4. 检查证书链
openssl s_client -connect localhost:3443 -showcerts
```

## 浏览器警告

### 问题 10: "您的连接不是私密连接"

**警告信息**：
```
NET::ERR_CERT_AUTHORITY_INVALID
您的连接不是私密连接
```

**原因**：使用自签名证书，浏览器不信任。

**解决方案**：

**方案 1：使用 mkcert（推荐）**
```bash
npm run cert:setup-mkcert
npm run dev:https
```

**方案 2：手动信任证书**

**Chrome/Edge**：
1. 点击"高级"
2. 点击"继续前往 localhost（不安全）"
3. 或导入证书到系统信任存储

**Firefox**：
1. 点击"高级"
2. 点击"接受风险并继续"

**Safari**：
1. 点击"显示详细信息"
2. 点击"访问此网站"

**方案 3：导入证书到系统（Windows）**
```bash
# 1. 双击 cert.pem
# 2. 点击"安装证书"
# 3. 选择"本地计算机"
# 4. 选择"将所有的证书都放入下列存储"
# 5. 选择"受信任的根证书颁发机构"
# 6. 完成安装
```

**方案 4：导入证书到系统（macOS）**
```bash
# 1. 打开"钥匙串访问"
# 2. 拖拽 cert.pem 到"系统"钥匙串
# 3. 双击证书
# 4. 展开"信任"
# 5. 设置"使用此证书时"为"始终信任"
```

### 问题 11: "NET::ERR_CERT_COMMON_NAME_INVALID"

**原因**：证书的 Common Name 或 SAN 与访问的域名不匹配。

**解决方案**：参考"问题 3: 证书域名不匹配"。

### 问题 12: "NET::ERR_CERT_DATE_INVALID"

**原因**：证书已过期或尚未生效。

**解决方案**：参考"问题 2: 证书已过期"。

## 端口冲突

### 问题 13: 端口已被占用

**错误信息**：
```
Error: listen EADDRINUSE: address already in use :::3443
```

**原因**：端口被其他进程占用。

**解决方案**：

```bash
# 1. 查找占用端口的进程
# macOS/Linux
lsof -i :3443
# 或
netstat -tlnp | grep 3443

# Windows
netstat -ano | findstr :3443

# 2. 终止进程
# macOS/Linux
kill -9 <PID>

# Windows
taskkill /PID <PID> /F

# 3. 或使用其他端口
# 修改 .env
HTTPS_PORT=3444

# 4. 重启服务
npm run dev:https
```

### 问题 14: 权限不足（端口 < 1024）

**错误信息**：
```
Error: listen EACCES: permission denied 0.0.0.0:443
```

**原因**：非 root 用户无法绑定 1024 以下的端口。

**解决方案**：

```bash
# 方案 1：使用高端口（推荐）
HTTPS_PORT=3443

# 方案 2：使用 sudo（不推荐）
sudo npm run dev:https

# 方案 3：授予 Node.js 绑定低端口的权限（Linux）
sudo setcap 'cap_net_bind_service=+ep' $(which node)

# 方案 4：使用 Nginx 反向代理（生产环境推荐）
# Nginx 监听 443，转发到 Node.js 3443
```

## Nginx 问题

### 问题 15: 502 Bad Gateway

**错误信息**：浏览器显示"502 Bad Gateway"。

**原因**：Nginx 无法连接到后端 Node.js 服务。

**解决方案**：

```bash
# 1. 检查 Node.js 是否运行
pm2 status
# 或
ps aux | grep node

# 2. 检查 Node.js 端口
netstat -tlnp | grep 3000

# 3. 检查 Nginx 配置
sudo nginx -t

# 4. 查看 Nginx 错误日志
sudo tail -f /var/log/nginx/error.log

# 5. 检查 proxy_pass 配置
# 应该是：proxy_pass http://localhost:3000;

# 6. 检查防火墙
sudo ufw status

# 7. 测试本地连接
curl http://localhost:3000/api/health

# 8. 重启服务
pm2 restart all
sudo systemctl reload nginx
```

### 问题 16: 504 Gateway Timeout

**错误信息**：浏览器显示"504 Gateway Timeout"。

**原因**：后端响应超时。

**解决方案**：

```nginx
# 增加 Nginx 超时时间
server {
    location / {
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
        proxy_read_timeout 300s;
    }
}
```

```bash
# 重载 Nginx
sudo nginx -t
sudo systemctl reload nginx

# 检查后端性能
pm2 monit

# 查看慢查询日志
tail -f logs/slow-query.log
```

### 问题 17: Nginx 配置测试失败

**错误信息**：
```
nginx: [emerg] cannot load certificate "/etc/letsencrypt/live/api.yourdomain.com/fullchain.pem"
```

**原因**：证书文件不存在或权限不足。

**解决方案**：

```bash
# 1. 检查证书文件
sudo ls -la /etc/letsencrypt/live/api.yourdomain.com/

# 2. 检查权限
sudo chmod 644 /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem
sudo chmod 600 /etc/letsencrypt/live/api.yourdomain.com/privkey.pem

# 3. 如果证书不存在，重新申请
sudo certbot --nginx -d api.yourdomain.com

# 4. 测试配置
sudo nginx -t

# 5. 重载 Nginx
sudo systemctl reload nginx
```

## 小程序问题

### 问题 18: 小程序真机无法访问

**错误信息**：
```
request:fail ssl hand shake error
```

**原因**：小程序要求使用受信任的 CA 证书和公网域名。

**解决方案**：

```bash
# 方案 1：使用 ngrok（推荐）
npm run ngrok
# 复制 ngrok URL 并配置到小程序后台

# 方案 2：使用 cpolar
# 访问 https://www.cpolar.com/
# 下载并安装客户端

# 方案 3：使用真实域名 + Let's Encrypt
# 参考生产环境部署指南

# 注意：自签名证书和 mkcert 证书都不能用于小程序真机
```

### 问题 19: 不在合法域名列表中

**错误信息**：
```
request:fail url not in domain list
```

**原因**：未在小程序后台配置服务器域名。

**解决方案**：

```bash
# 1. 登录微信公众平台
# https://mp.weixin.qq.com/

# 2. 进入"开发" > "开发管理" > "开发设置"

# 3. 找到"服务器域名"，点击"修改"

# 4. 在"request 合法域名"中添加域名
# 例如：https://abc123.ngrok.io

# 5. 保存配置

# 6. 重新编译小程序

# 注意：
# - 必须使用 HTTPS
# - 不要包含端口号
# - 不要包含路径
# - 每月只能修改 5 次
```

### 问题 20: ngrok 域名频繁变化

**原因**：ngrok 免费版每次启动分配随机域名。

**解决方案**：

```bash
# 方案 1：升级到 ngrok 付费版
# 获得固定子域名：https://myapp.ngrok.io

# 方案 2：使用 cpolar（免费版提供固定域名）
# 访问 https://www.cpolar.com/

# 方案 3：自建 frp
# 需要有公网服务器

# 方案 4：使用 Cloudflare Tunnel
# 免费且提供固定域名
```

## 性能问题

### 问题 21: HTTPS 响应慢

**原因**：SSL 握手开销、证书验证、加密解密。

**解决方案**：

```nginx
# 1. 启用 SSL Session 缓存
ssl_session_cache shared:SSL:10m;
ssl_session_timeout 10m;

# 2. 启用 HTTP/2
listen 443 ssl http2;

# 3. 启用 OCSP Stapling
ssl_stapling on;
ssl_stapling_verify on;

# 4. 使用现代加密套件
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256';

# 5. 启用 gzip 压缩
gzip on;
gzip_types text/plain text/css application/json application/javascript;
```

```bash
# 重载 Nginx
sudo nginx -t
sudo systemctl reload nginx
```

### 问题 22: 内存占用高

**原因**：SSL 连接占用内存。

**解决方案**：

```bash
# 1. 限制 worker 连接数
# /etc/nginx/nginx.conf
events {
    worker_connections 1024;
}

# 2. 限制 Node.js 内存
# ecosystem.config.js
max_memory_restart: '1G'

# 3. 监控内存使用
pm2 monit
htop

# 4. 优化 SSL 缓存
ssl_session_cache shared:SSL:10m;
```

## 诊断工具

### 工具 1: OpenSSL 命令行

```bash
# 查看证书信息
openssl x509 -in cert.pem -text -noout

# 查看证书有效期
openssl x509 -in cert.pem -noout -dates

# 查看证书主题
openssl x509 -in cert.pem -noout -subject

# 查看证书 SAN
openssl x509 -in cert.pem -noout -text | grep -A1 "Subject Alternative Name"

# 测试 SSL 连接
openssl s_client -connect localhost:3443

# 验证证书和私钥匹配
openssl x509 -noout -modulus -in cert.pem | openssl md5
openssl rsa -noout -modulus -in key.pem | openssl md5

# 查看证书链
openssl s_client -connect api.yourdomain.com:443 -showcerts
```

### 工具 2: curl 测试

```bash
# 基本测试
curl https://localhost:3443/api/health

# 忽略证书验证
curl -k https://localhost:3443/api/health

# 显示详细信息
curl -v https://localhost:3443/api/health

# 显示响应头
curl -I https://localhost:3443/api/health

# 测试 HTTP/2
curl --http2 -v https://localhost:3443/api/health

# 指定 CA 证书
curl --cacert src/ssl/local/cert.pem https://localhost:3443/api/health
```

### 工具 3: 在线 SSL 测试

```bash
# SSL Labs（最权威）
https://www.ssllabs.com/ssltest/

# 输入域名，等待测试完成
# 会给出详细的评分和建议

# 其他工具
https://www.digicert.com/help/
https://www.sslshopper.com/ssl-checker.html
```

### 工具 4: 浏览器开发者工具

```bash
# Chrome DevTools
# 1. 打开开发者工具（F12）
# 2. 切换到"Security"标签
# 3. 查看证书信息和安全问题

# 查看证书详情
# 1. 点击地址栏的锁图标
# 2. 点击"证书"
# 3. 查看证书链、有效期、SAN 等

# 网络面板
# 1. 切换到"Network"标签
# 2. 查看请求的 Protocol（HTTP/1.1、h2）
# 3. 查看 SSL 握手时间
```

### 工具 5: 系统诊断

```bash
# 检查端口监听
netstat -tlnp | grep 3443
lsof -i :3443

# 检查进程
ps aux | grep node
pm2 status

# 检查防火墙
sudo ufw status
sudo firewall-cmd --list-all

# 检查 DNS 解析
nslookup api.yourdomain.com
dig api.yourdomain.com

# 检查路由
traceroute api.yourdomain.com
ping api.yourdomain.com

# 检查系统日志
tail -f /var/log/syslog
journalctl -u nginx -f
```

### 工具 6: Node.js 调试

```javascript
// 启用 TLS 调试
process.env.NODE_DEBUG = 'tls';

// 查看 TLS 版本
const tls = require('tls');
console.log(tls.DEFAULT_MIN_VERSION);
console.log(tls.DEFAULT_MAX_VERSION);

// 测试证书加载
const fs = require('fs');
const https = require('https');

try {
  const cert = fs.readFileSync('src/ssl/local/cert.pem');
  const key = fs.readFileSync('src/ssl/local/key.pem');
  console.log('证书加载成功');
} catch (err) {
  console.error('证书加载失败:', err);
}
```

## 快速诊断流程

### 开发环境问题

```bash
# 1. 检查证书文件
ls -la src/ssl/local/

# 2. 检查环境变量
cat .env | grep -E "(HTTPS|SSL)"

# 3. 检查端口
netstat -tlnp | grep 3443

# 4. 测试证书
openssl x509 -in src/ssl/local/cert.pem -noout -dates

# 5. 启动服务并查看日志
npm run dev:https

# 6. 测试访问
curl -k https://localhost:3443/api/health
```

### 生产环境问题

```bash
# 1. 检查 Nginx 状态
sudo systemctl status nginx

# 2. 检查 Node.js 状态
pm2 status

# 3. 检查证书
sudo certbot certificates

# 4. 测试 Nginx 配置
sudo nginx -t

# 5. 查看错误日志
sudo tail -f /var/log/nginx/error.log
pm2 logs

# 6. 测试访问
curl https://api.yourdomain.com/api/health

# 7. SSL 测试
openssl s_client -connect api.yourdomain.com:443
```

## 获取帮助

如果以上方案都无法解决问题，可以：

1. **查看项目文档**：
   - [HTTPS 配置总览](./https-configuration.md)
   - [开发环境配置](./development-https-setup.md)
   - [ngrok 集成指南](./ngrok-integration-guide.md)
   - [生产环境部署](./production-deployment.md)

2. **收集诊断信息**：
   - 错误信息和堆栈跟踪
   - 相关配置文件
   - 系统和软件版本
   - 操作步骤

3. **搜索类似问题**：
   - Stack Overflow
   - GitHub Issues
   - 官方文档

4. **寻求社区帮助**：
   - 提供完整的错误信息
   - 说明已尝试的解决方案
   - 提供可复现的步骤

## 相关资源

- [OpenSSL 文档](https://www.openssl.org/docs/)
- [mkcert GitHub](https://github.com/FiloSottile/mkcert)
- [Nginx 文档](https://nginx.org/en/docs/)
- [Let's Encrypt 文档](https://letsencrypt.org/docs/)
- [Node.js HTTPS 文档](https://nodejs.org/api/https.html)
- [SSL Labs 测试](https://www.ssllabs.com/ssltest/)
