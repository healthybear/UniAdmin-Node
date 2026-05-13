# 生产环境部署指南

本文档详细介绍如何在生产环境中部署 Node.js 应用，配置 Nginx 反向代理和 Let's Encrypt SSL 证书。

## 目录

- [部署架构](#部署架构)
- [服务器准备](#服务器准备)
- [Nginx 配置](#nginx-配置)
- [SSL 证书配置](#ssl-证书配置)
- [Node.js 部署](#nodejs-部署)
- [安全最佳实践](#安全最佳实践)
- [性能优化](#性能优化)
- [监控和维护](#监控和维护)
- [常见问题](#常见问题)

## 部署架构

### 推荐架构

```
Internet
    ↓
Nginx (443/80)
    ↓ (反向代理)
Node.js (3000)
    ↓
MongoDB / Redis
```

### 架构优势

- **Nginx 处理 HTTPS**：性能更好，配置更灵活
- **Node.js 专注业务**：无需处理 SSL，代码更简洁
- **负载均衡**：Nginx 可以分发请求到多个 Node.js 实例
- **静态文件服务**：Nginx 高效处理静态资源
- **安全隔离**：Node.js 不直接暴露到公网

### 端口规划

- **80**：HTTP（自动重定向到 HTTPS）
- **443**：HTTPS（Nginx）
- **3000**：Node.js（仅内网访问）
- **27017**：MongoDB（仅内网访问）
- **6379**：Redis（仅内网访问）

## 服务器准备

### 2.1 系统要求

- **操作系统**：Ubuntu 20.04+ / CentOS 7+ / Debian 10+
- **内存**：至少 1GB（推荐 2GB+）
- **CPU**：1 核心+
- **磁盘**：至少 20GB
- **域名**：已解析到服务器 IP

### 2.2 更新系统

```bash
# Ubuntu/Debian
sudo apt update
sudo apt upgrade -y

# CentOS/RHEL
sudo yum update -y
```

### 2.3 安装必要软件

```bash
# Ubuntu/Debian
sudo apt install -y curl wget git build-essential

# CentOS/RHEL
sudo yum install -y curl wget git gcc-c++ make
```

### 2.4 安装 Node.js

```bash
# 使用 NodeSource 仓库（推荐）
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# 或使用 nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20

# 验证安装
node --version
npm --version
```

### 2.5 安装 pnpm

```bash
npm install -g pnpm
pnpm --version
```

### 2.6 安装 Nginx

```bash
# Ubuntu/Debian
sudo apt install -y nginx

# CentOS/RHEL
sudo yum install -y nginx

# 启动 Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# 验证安装
nginx -v
sudo systemctl status nginx
```

### 2.7 配置防火墙

```bash
# Ubuntu/Debian (UFW)
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable

# CentOS/RHEL (firewalld)
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

## Nginx 配置

### 3.1 基础配置

创建 Nginx 配置文件：

```bash
sudo nano /etc/nginx/sites-available/api.yourdomain.com
```

基础配置（HTTP）：

```nginx
# /etc/nginx/sites-available/api.yourdomain.com

# HTTP 服务器（稍后会重定向到 HTTPS）
server {
    listen 80;
    listen [::]:80;
    server_name api.yourdomain.com;

    # 日志配置
    access_log /var/log/nginx/api.yourdomain.com.access.log;
    error_log /var/log/nginx/api.yourdomain.com.error.log;

    # 反向代理到 Node.js
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        
        # 代理头
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 缓存配置
        proxy_cache_bypass $http_upgrade;
        
        # 超时配置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

### 3.2 启用配置

```bash
# 创建符号链接
sudo ln -s /etc/nginx/sites-available/api.yourdomain.com /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重载 Nginx
sudo systemctl reload nginx
```

### 3.3 验证配置

```bash
# 测试 HTTP 访问
curl http://api.yourdomain.com/api/health
```

## SSL 证书配置

### 4.1 安装 Certbot

```bash
# Ubuntu/Debian
sudo apt install -y certbot python3-certbot-nginx

# CentOS/RHEL
sudo yum install -y certbot python3-certbot-nginx
```

### 4.2 申请证书

```bash
# 自动配置 Nginx
sudo certbot --nginx -d api.yourdomain.com

# 或手动配置
sudo certbot certonly --nginx -d api.yourdomain.com
```

按照提示操作：
1. 输入邮箱地址（用于证书过期提醒）
2. 同意服务条款
3. 选择是否接收邮件
4. 选择是否重定向 HTTP 到 HTTPS（推荐选择重定向）

### 4.3 完整 HTTPS 配置

Certbot 会自动修改 Nginx 配置，或者手动配置：

```nginx
# /etc/nginx/sites-available/api.yourdomain.com

# HTTP 重定向到 HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name api.yourdomain.com;
    
    # Let's Encrypt 验证
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }
    
    # 重定向到 HTTPS
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# HTTPS 服务器
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name api.yourdomain.com;

    # SSL 证书
    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;
    
    # SSL 配置（由 Certbot 生成）
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # 安全头
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # 日志配置
    access_log /var/log/nginx/api.yourdomain.com.access.log;
    error_log /var/log/nginx/api.yourdomain.com.error.log;

    # 客户端上传大小限制
    client_max_body_size 10M;

    # 反向代理到 Node.js
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        
        # 代理头
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 缓存配置
        proxy_cache_bypass $http_upgrade;
        
        # 超时配置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # 静态文件（如果有）
    location /static/ {
        alias /var/www/api.yourdomain.com/static/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

### 4.4 测试 HTTPS

```bash
# 重载 Nginx
sudo nginx -t
sudo systemctl reload nginx

# 测试 HTTPS 访问
curl https://api.yourdomain.com/api/health

# 测试 SSL 配置
# 访问：https://www.ssllabs.com/ssltest/
```

### 4.5 自动续期

Let's Encrypt 证书有效期 90 天，需要定期续期。

```bash
# 测试续期
sudo certbot renew --dry-run

# Certbot 会自动创建 cron 任务或 systemd timer
# 查看自动续期配置
sudo systemctl list-timers | grep certbot

# 手动续期
sudo certbot renew

# 续期后重载 Nginx
sudo certbot renew --deploy-hook "systemctl reload nginx"
```

## Node.js 部署

### 5.1 创建部署用户

```bash
# 创建专用用户
sudo useradd -m -s /bin/bash nodeapp
sudo passwd nodeapp

# 切换到部署用户
sudo su - nodeapp
```

### 5.2 部署代码

```bash
# 克隆代码
cd ~
git clone https://github.com/yourusername/uni-admin-node.git
cd uni-admin-node

# 安装依赖
pnpm install --prod

# 构建项目
pnpm run build
```

### 5.3 配置环境变量

```bash
# 创建生产环境配置
cp .env.example .env.production

# 编辑配置
nano .env.production
```

生产环境配置示例：

```bash
# 环境
NODE_ENV=production

# 服务器配置
PORT=3000
SERVER_MODE=production

# HTTP/HTTPS 配置
ENABLE_HTTP=true
ENABLE_HTTPS=false  # Nginx 处理 HTTPS

# 公开访问地址
PUBLIC_URL=https://api.yourdomain.com

# 数据库
MONGODB_URI=mongodb://localhost:27017/uni-admin-prod

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
REDIS_DB=0

# JWT（使用强密钥）
JWT_SECRET=your-super-secret-jwt-key-at-least-32-characters-long-production
JWT_ACCESS_TOKEN_EXPIRES_IN=15m
JWT_REFRESH_TOKEN_EXPIRES_IN=7d

# 短信服务
SMS_PROVIDER=aliyun
SMS_ACCESS_KEY_ID=your-access-key-id
SMS_ACCESS_KEY_SECRET=your-access-key-secret
SMS_SIGN_NAME=your-sign-name
SMS_TEMPLATE_CODE=your-template-code

# 微信小程序
WECHAT_APP_ID=your-wechat-app-id
WECHAT_APP_SECRET=your-wechat-app-secret

# 日志
LOG_LEVEL=info
```

### 5.4 使用 PM2 管理进程

```bash
# 安装 PM2
npm install -g pm2

# 创建 PM2 配置文件
nano ecosystem.config.js
```

PM2 配置：

```javascript
module.exports = {
  apps: [{
    name: 'uni-admin-api',
    script: './dist/server.js',
    instances: 'max',  // 使用所有 CPU 核心
    exec_mode: 'cluster',
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    max_memory_restart: '1G',
    watch: false
  }]
};
```

启动应用：

```bash
# 启动应用
pm2 start ecosystem.config.js --env production

# 查看状态
pm2 status

# 查看日志
pm2 logs

# 监控
pm2 monit

# 设置开机自启
pm2 startup
pm2 save
```

### 5.5 验证部署

```bash
# 测试本地访问
curl http://localhost:3000/api/health

# 测试公网访问
curl https://api.yourdomain.com/api/health
```

## 安全最佳实践

### 6.1 系统安全

```bash
# 1. 禁用 root SSH 登录
sudo nano /etc/ssh/sshd_config
# 设置：PermitRootLogin no
sudo systemctl restart sshd

# 2. 使用 SSH 密钥认证
ssh-keygen -t ed25519 -C "your-email@example.com"
# 将公钥添加到 ~/.ssh/authorized_keys

# 3. 配置 fail2ban 防止暴力破解
sudo apt install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban

# 4. 定期更新系统
sudo apt update && sudo apt upgrade -y
```

### 6.2 Nginx 安全

```nginx
# 隐藏 Nginx 版本
http {
    server_tokens off;
}

# 限制请求速率
http {
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
}

server {
    location /api/ {
        limit_req zone=api burst=20 nodelay;
    }
}

# 限制连接数
http {
    limit_conn_zone $binary_remote_addr zone=addr:10m;
}

server {
    limit_conn addr 10;
}
```

### 6.3 应用安全

```bash
# 1. 使用强密钥
# JWT_SECRET 至少 32 字符，使用随机生成
openssl rand -base64 32

# 2. 设置文件权限
chmod 600 .env.production
chmod 600 src/ssl/production/*

# 3. 不要提交敏感信息
# 确保 .gitignore 包含：
# .env.production
# src/ssl/production/
# logs/

# 4. 定期更新依赖
pnpm update
pnpm audit
pnpm audit fix
```

### 6.4 数据库安全

```bash
# MongoDB
# 1. 启用认证
# 2. 创建专用用户
# 3. 限制网络访问
# 4. 定期备份

# Redis
# 1. 设置密码
# 2. 绑定到 localhost
# 3. 禁用危险命令
# 4. 使用 SSL/TLS（如果需要）
```

### 6.5 SSL/TLS 安全

```nginx
# 使用现代加密套件
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384';
ssl_prefer_server_ciphers off;

# 启用 OCSP Stapling
ssl_stapling on;
ssl_stapling_verify on;
ssl_trusted_certificate /etc/letsencrypt/live/api.yourdomain.com/chain.pem;

# DNS 解析器
resolver 8.8.8.8 8.8.4.4 valid=300s;
resolver_timeout 5s;
```

## 性能优化

### 7.1 Nginx 优化

```nginx
# /etc/nginx/nginx.conf

# Worker 进程数（通常等于 CPU 核心数）
worker_processes auto;

# 每个 worker 的最大连接数
events {
    worker_connections 1024;
    use epoll;
}

http {
    # 启用 gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript 
               application/json application/javascript application/xml+rss;

    # 缓存配置
    proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=api_cache:10m 
                     max_size=1g inactive=60m use_temp_path=off;

    # 连接超时
    keepalive_timeout 65;
    keepalive_requests 100;

    # 缓冲区大小
    client_body_buffer_size 128k;
    client_max_body_size 10m;
    client_header_buffer_size 1k;
    large_client_header_buffers 4 4k;
}
```

### 7.2 Node.js 优化

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'uni-admin-api',
    script: './dist/server.js',
    instances: 'max',  // 使用所有 CPU 核心
    exec_mode: 'cluster',
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024'  // 限制内存使用
  }]
};
```

### 7.3 数据库优化

```bash
# MongoDB
# 1. 创建索引
# 2. 使用连接池
# 3. 启用查询缓存
# 4. 定期清理过期数据

# Redis
# 1. 使用合适的数据结构
# 2. 设置过期时间
# 3. 启用持久化
# 4. 监控内存使用
```

### 7.4 CDN 加速

```nginx
# 静态资源使用 CDN
location /static/ {
    alias /var/www/api.yourdomain.com/static/;
    expires 30d;
    add_header Cache-Control "public, immutable";
    add_header Access-Control-Allow-Origin "*";
}
```

## 监控和维护

### 8.1 日志管理

```bash
# Nginx 日志
tail -f /var/log/nginx/api.yourdomain.com.access.log
tail -f /var/log/nginx/api.yourdomain.com.error.log

# PM2 日志
pm2 logs

# 应用日志
tail -f logs/app.log

# 日志轮转（logrotate）
sudo nano /etc/logrotate.d/nginx
```

### 8.2 性能监控

```bash
# PM2 监控
pm2 monit

# 系统资源
htop
iotop
nethogs

# Nginx 状态
# 在 Nginx 配置中启用 stub_status
location /nginx_status {
    stub_status on;
    access_log off;
    allow 127.0.0.1;
    deny all;
}
```

### 8.3 健康检查

```bash
# 创建健康检查脚本
nano /usr/local/bin/health-check.sh
```

```bash
#!/bin/bash

# 检查 Nginx
if ! systemctl is-active --quiet nginx; then
    echo "Nginx is down!"
    sudo systemctl restart nginx
fi

# 检查 Node.js
if ! pm2 status | grep -q "online"; then
    echo "Node.js is down!"
    pm2 restart all
fi

# 检查 SSL 证书过期时间
certbot certificates
```

```bash
# 设置定时任务
chmod +x /usr/local/bin/health-check.sh
crontab -e
# 添加：*/5 * * * * /usr/local/bin/health-check.sh
```

### 8.4 备份策略

```bash
# 数据库备份脚本
nano /usr/local/bin/backup-db.sh
```

```bash
#!/bin/bash

BACKUP_DIR="/backup/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份 MongoDB
mongodump --out $BACKUP_DIR/$DATE

# 压缩备份
tar -czf $BACKUP_DIR/$DATE.tar.gz $BACKUP_DIR/$DATE
rm -rf $BACKUP_DIR/$DATE

# 删除 7 天前的备份
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/$DATE.tar.gz"
```

```bash
# 设置定时备份
chmod +x /usr/local/bin/backup-db.sh
crontab -e
# 添加：0 2 * * * /usr/local/bin/backup-db.sh
```

### 8.5 更新部署

```bash
# 创建部署脚本
nano /home/nodeapp/deploy.sh
```

```bash
#!/bin/bash

set -e

echo "Starting deployment..."

# 拉取最新代码
cd /home/nodeapp/uni-admin-node
git pull origin main

# 安装依赖
pnpm install --prod

# 构建项目
pnpm run build

# 重启应用
pm2 reload ecosystem.config.js --env production

echo "Deployment completed!"
```

```bash
chmod +x /home/nodeapp/deploy.sh
```

## 常见问题

### Q1: 502 Bad Gateway

**原因**：Nginx 无法连接到 Node.js。

**解决方案**：
```bash
# 检查 Node.js 是否运行
pm2 status

# 检查端口是否监听
netstat -tlnp | grep 3000

# 检查防火墙
sudo ufw status

# 查看 Nginx 错误日志
sudo tail -f /var/log/nginx/error.log
```

### Q2: 证书申请失败

**原因**：域名未正确解析或端口 80 被占用。

**解决方案**：
```bash
# 检查域名解析
nslookup api.yourdomain.com

# 检查端口 80
sudo netstat -tlnp | grep :80

# 停止 Nginx
sudo systemctl stop nginx

# 重新申请证书
sudo certbot certonly --standalone -d api.yourdomain.com

# 启动 Nginx
sudo systemctl start nginx
```

### Q3: PM2 进程频繁重启

**原因**：内存溢出或未捕获的异常。

**解决方案**：
```bash
# 查看日志
pm2 logs --lines 100

# 增加内存限制
# 修改 ecosystem.config.js
max_memory_restart: '2G'

# 重启应用
pm2 reload ecosystem.config.js
```

### Q4: 性能问题

**解决方案**：
```bash
# 检查系统资源
htop

# 检查 Node.js 性能
pm2 monit

# 启用 Nginx 缓存
# 在 Nginx 配置中添加缓存规则

# 优化数据库查询
# 添加索引，使用查询分析
```

### Q5: SSL 证书过期

**解决方案**：
```bash
# 手动续期
sudo certbot renew

# 检查自动续期
sudo systemctl status certbot.timer

# 测试续期
sudo certbot renew --dry-run
```

## 下一步

- 遇到问题：查看 [HTTPS 故障排查指南](./troubleshooting-https.md)
- 返回总览：[HTTPS 配置总览](./https-configuration.md)
- 开发环境：[开发环境 HTTPS 配置指南](./development-https-setup.md)
- 真机测试：[ngrok 集成指南](./ngrok-integration-guide.md)

## 相关资源

- [Nginx 官方文档](https://nginx.org/en/docs/)
- [Let's Encrypt 文档](https://letsencrypt.org/docs/)
- [PM2 文档](https://pm2.keymetrics.io/docs/)
- [Node.js 生产最佳实践](https://nodejs.org/en/docs/guides/nodejs-docker-webapp/)
- [SSL Labs 测试](https://www.ssllabs.com/ssltest/)
