# 部署文档

本文档说明如何部署 Uni Admin Node 项目到生产环境。

## 目录

- [环境要求](#环境要求)
- [Redis 部署](#redis-部署)
- [MongoDB 部署](#mongodb-部署)
- [应用部署](#应用部署)
- [环境变量配置](#环境变量配置)
- [安全配置](#安全配置)
- [监控和日志](#监控和日志)
- [常见问题](#常见问题)

---

## 环境要求

### 服务器配置

**最低配置：**
- CPU: 2 核
- 内存: 4GB
- 磁盘: 20GB
- 操作系统: Ubuntu 20.04+ / CentOS 7+

**推荐配置：**
- CPU: 4 核
- 内存: 8GB
- 磁盘: 50GB SSD
- 操作系统: Ubuntu 22.04 LTS

### 软件依赖

- Node.js: 18.x 或更高版本
- pnpm: 8.x 或更高版本
- Redis: 6.x 或更高版本
- MongoDB: 6.x 或更高版本
- Nginx: 1.18+ (可选，用于反向代理)
- PM2: 5.x (可选，用于进程管理)

---

## Redis 部署

### 1. 安装 Redis

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install redis-server
```

**CentOS/RHEL:**
```bash
sudo yum install epel-release
sudo yum install redis
```

**使用 Docker:**
```bash
docker run -d \
  --name redis \
  -p 6379:6379 \
  -v /data/redis:/data \
  redis:7-alpine \
  redis-server --appendonly yes --requirepass your-password
```

### 2. 配置 Redis

编辑配置文件 `/etc/redis/redis.conf`：

```conf
# 绑定地址（生产环境建议使用内网 IP）
bind 127.0.0.1

# 端口
port 6379

# 设置密码（必须）
requirepass your-strong-password-here

# 持久化配置
save 900 1
save 300 10
save 60 10000

# AOF 持久化
appendonly yes
appendfilename "appendonly.aof"

# 最大内存（根据服务器配置调整）
maxmemory 2gb
maxmemory-policy allkeys-lru

# 日志
loglevel notice
logfile /var/log/redis/redis-server.log
```

### 3. 启动 Redis

```bash
# 启动服务
sudo systemctl start redis-server

# 设置开机自启
sudo systemctl enable redis-server

# 检查状态
sudo systemctl status redis-server

# 测试连接
redis-cli -a your-password ping
# 应该返回 PONG
```

### 4. Redis 安全配置

**防火墙配置（如果需要远程访问）：**
```bash
# 仅允许特定 IP 访问
sudo ufw allow from 192.168.1.100 to any port 6379

# 或使用 iptables
sudo iptables -A INPUT -p tcp -s 192.168.1.100 --dport 6379 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 6379 -j DROP
```

**建议：**
- ✅ 使用强密码（至少 32 位随机字符）
- ✅ 禁用危险命令：`rename-command FLUSHDB ""`
- ✅ 限制最大连接数：`maxclients 10000`
- ✅ 启用 TLS（Redis 6.0+）
- ✅ 定期备份数据

---

## MongoDB 部署

### 1. 安装 MongoDB

**Ubuntu 22.04:**
```bash
# 导入公钥
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# 添加源
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# 安装
sudo apt update
sudo apt install -y mongodb-org
```

**使用 Docker:**
```bash
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -v /data/mongodb:/data/db \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=your-password \
  mongo:6
```

### 2. 配置 MongoDB

编辑配置文件 `/etc/mongod.conf`：

```yaml
# 网络配置
net:
  port: 27017
  bindIp: 127.0.0.1  # 生产环境建议使用内网 IP

# 存储配置
storage:
  dbPath: /var/lib/mongodb
  journal:
    enabled: true

# 日志配置
systemLog:
  destination: file
  logAppend: true
  path: /var/log/mongodb/mongod.log

# 安全配置
security:
  authorization: enabled

# 副本集配置（可选，用于高可用）
# replication:
#   replSetName: "rs0"
```

### 3. 启动 MongoDB

```bash
# 启动服务
sudo systemctl start mongod

# 设置开机自启
sudo systemctl enable mongod

# 检查状态
sudo systemctl status mongod
```

### 4. 创建管理员用户

```bash
# 连接到 MongoDB
mongosh

# 切换到 admin 数据库
use admin

# 创建管理员用户
db.createUser({
  user: "admin",
  pwd: "your-strong-password",
  roles: [ { role: "userAdminAnyDatabase", db: "admin" }, "readWriteAnyDatabase" ]
})

# 退出
exit
```

### 5. 创建应用数据库用户

```bash
# 使用管理员身份连接
mongosh -u admin -p your-strong-password --authenticationDatabase admin

# 切换到应用数据库
use uni_admin_demo

# 创建应用用户
db.createUser({
  user: "uni_admin_user",
  pwd: "app-user-password",
  roles: [ { role: "readWrite", db: "uni_admin_demo" } ]
})

# 退出
exit
```

### 6. MongoDB 安全配置

**防火墙配置：**
```bash
# 仅允许特定 IP 访问
sudo ufw allow from 192.168.1.100 to any port 27017
```

**建议：**
- ✅ 启用认证（必须）
- ✅ 使用强密码
- ✅ 限制网络访问
- ✅ 定期备份数据
- ✅ 启用 TLS/SSL
- ✅ 配置副本集（高可用）

---

## 应用部署

### 1. 准备代码

```bash
# 克隆代码
git clone https://github.com/your-org/uni-admin-node.git
cd uni-admin-node

# 安装依赖
pnpm install

# 构建项目
pnpm run build
```

### 2. 配置环境变量

创建 `.env` 文件：

```env
# 环境配置
NODE_ENV=production

# 服务器配置
PORT=3000

# MongoDB 连接地址（使用认证）
MONGODB_URI=mongodb://uni_admin_user:app-user-password@localhost:27017

# Redis 配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
REDIS_DB=0

# JWT 配置（必须修改）
JWT_SECRET=your-super-secret-jwt-key-at-least-32-characters-long-production
JWT_ACCESS_TOKEN_EXPIRES_IN=15m
JWT_REFRESH_TOKEN_EXPIRES_IN=7d

# 短信服务配置
SMS_PROVIDER=aliyun
SMS_ACCESS_KEY_ID=your-aliyun-access-key-id
SMS_ACCESS_KEY_SECRET=your-aliyun-access-key-secret
SMS_SIGN_NAME=your-sms-sign-name
SMS_TEMPLATE_CODE=your-template-code

# 微信小程序配置
WECHAT_APP_ID=your-wechat-app-id
WECHAT_APP_SECRET=your-wechat-app-secret

# 日志配置
LOG_LEVEL=info
```

### 3. 使用 PM2 部署

**安装 PM2:**
```bash
npm install -g pm2
```

**创建 PM2 配置文件 `ecosystem.config.js`:**
```javascript
module.exports = {
  apps: [{
    name: 'uni-admin-node',
    script: './dist/server.js',
    instances: 2,  // 根据 CPU 核心数调整
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    merge_logs: true,
    autorestart: true,
    max_memory_restart: '1G',
    watch: false
  }]
};
```

**启动应用:**
```bash
# 启动
pm2 start ecosystem.config.js

# 查看状态
pm2 status

# 查看日志
pm2 logs uni-admin-node

# 设置开机自启
pm2 startup
pm2 save
```

### 4. 使用 Nginx 反向代理

**安装 Nginx:**
```bash
sudo apt install nginx
```

**配置 Nginx `/etc/nginx/sites-available/uni-admin-node`:**
```nginx
upstream uni_admin_backend {
    server 127.0.0.1:3000;
    keepalive 64;
}

server {
    listen 80;
    server_name api.yourdomain.com;

    # 重定向到 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    # SSL 证书配置
    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # 日志
    access_log /var/log/nginx/uni-admin-access.log;
    error_log /var/log/nginx/uni-admin-error.log;

    # 请求体大小限制
    client_max_body_size 10M;

    # 代理配置
    location / {
        proxy_pass http://uni_admin_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # 超时配置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # 健康检查
    location /health {
        proxy_pass http://uni_admin_backend/health;
        access_log off;
    }
}
```

**启用配置:**
```bash
# 创建软链接
sudo ln -s /etc/nginx/sites-available/uni-admin-node /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启 Nginx
sudo systemctl restart nginx
```

### 5. 配置 SSL 证书（Let's Encrypt）

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d api.yourdomain.com

# 自动续期
sudo certbot renew --dry-run
```

---

## 环境变量配置

### 必须配置的环境变量

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `NODE_ENV` | 运行环境 | `production` |
| `PORT` | 服务端口 | `3000` |
| `MONGODB_URI` | MongoDB 连接地址 | `mongodb://user:pass@host:27017` |
| `REDIS_HOST` | Redis 主机地址 | `localhost` |
| `REDIS_PORT` | Redis 端口 | `6379` |
| `REDIS_PASSWORD` | Redis 密码 | `your-password` |
| `JWT_SECRET` | JWT 密钥（至少 32 字符） | `random-32-chars-string` |

### 可选配置的环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `JWT_ACCESS_TOKEN_EXPIRES_IN` | Access Token 有效期 | `15m` |
| `JWT_REFRESH_TOKEN_EXPIRES_IN` | Refresh Token 有效期 | `7d` |
| `LOG_LEVEL` | 日志级别 | `info` |
| `SMS_PROVIDER` | 短信服务提供商 | `mock` |

### 生成安全的 JWT_SECRET

```bash
# 使用 openssl 生成随机字符串
openssl rand -base64 32

# 或使用 Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## 安全配置

### 1. 服务器安全

**更新系统:**
```bash
sudo apt update && sudo apt upgrade -y
```

**配置防火墙:**
```bash
# 启用 UFW
sudo ufw enable

# 允许 SSH
sudo ufw allow 22/tcp

# 允许 HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 查看状态
sudo ufw status
```

**禁用 root 登录:**
```bash
# 编辑 SSH 配置
sudo nano /etc/ssh/sshd_config

# 修改以下配置
PermitRootLogin no
PasswordAuthentication no

# 重启 SSH
sudo systemctl restart sshd
```

### 2. 应用安全

**环境变量保护:**
```bash
# 设置文件权限
chmod 600 .env

# 不要将 .env 提交到 Git
echo ".env" >> .gitignore
```

**使用 HTTPS:**
- ✅ 强制使用 HTTPS
- ✅ 配置 HSTS 头
- ✅ 使用有效的 SSL 证书

**限流配置:**
```javascript
// 在应用中添加限流中间件
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分钟
  max: 100 // 限制 100 个请求
});

app.use('/api/', limiter);
```

### 3. 数据库安全

**MongoDB:**
- ✅ 启用认证
- ✅ 使用强密码
- ✅ 限制网络访问
- ✅ 定期备份
- ✅ 最小权限原则

**Redis:**
- ✅ 设置密码
- ✅ 禁用危险命令
- ✅ 限制网络访问
- ✅ 启用持久化

---

## 监控和日志

### 1. 应用监控

**使用 PM2 监控:**
```bash
# 实时监控
pm2 monit

# 查看详细信息
pm2 show uni-admin-node

# 查看日志
pm2 logs uni-admin-node --lines 100
```

**使用 PM2 Plus（可选）:**
```bash
# 注册 PM2 Plus
pm2 link <secret> <public>

# 查看仪表板
# https://app.pm2.io
```

### 2. 日志管理

**日志轮转配置 `/etc/logrotate.d/uni-admin-node`:**
```
/path/to/uni-admin-node/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data www-data
    sharedscripts
    postrotate
        pm2 reloadLogs
    endscript
}
```

**查看日志:**
```bash
# 应用日志
tail -f logs/combined.log
tail -f logs/error.log

# PM2 日志
pm2 logs uni-admin-node

# Nginx 日志
tail -f /var/log/nginx/uni-admin-access.log
tail -f /var/log/nginx/uni-admin-error.log
```

### 3. 健康检查

**配置健康检查脚本 `health-check.sh`:**
```bash
#!/bin/bash

HEALTH_URL="http://localhost:3000/health"
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" $HEALTH_URL)

if [ $RESPONSE -eq 200 ]; then
    echo "Health check passed"
    exit 0
else
    echo "Health check failed with status $RESPONSE"
    # 发送告警通知
    # curl -X POST https://your-alert-webhook.com/alert
    exit 1
fi
```

**配置定时任务:**
```bash
# 编辑 crontab
crontab -e

# 每 5 分钟检查一次
*/5 * * * * /path/to/health-check.sh >> /var/log/health-check.log 2>&1
```

---

## 备份策略

### 1. MongoDB 备份

**自动备份脚本 `backup-mongodb.sh`:**
```bash
#!/bin/bash

BACKUP_DIR="/backup/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)
MONGO_USER="admin"
MONGO_PASS="your-password"

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份所有数据库
mongodump \
  --username=$MONGO_USER \
  --password=$MONGO_PASS \
  --authenticationDatabase=admin \
  --out=$BACKUP_DIR/$DATE

# 压缩备份
tar -czf $BACKUP_DIR/$DATE.tar.gz -C $BACKUP_DIR $DATE
rm -rf $BACKUP_DIR/$DATE

# 删除 7 天前的备份
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/$DATE.tar.gz"
```

**配置定时备份:**
```bash
# 每天凌晨 2 点备份
0 2 * * * /path/to/backup-mongodb.sh >> /var/log/mongodb-backup.log 2>&1
```

### 2. Redis 备份

Redis 会自动生成 RDB 和 AOF 文件，定期复制这些文件即可：

```bash
#!/bin/bash

BACKUP_DIR="/backup/redis"
DATE=$(date +%Y%m%d_%H%M%S)
REDIS_DIR="/var/lib/redis"

mkdir -p $BACKUP_DIR

# 复制 RDB 文件
cp $REDIS_DIR/dump.rdb $BACKUP_DIR/dump_$DATE.rdb

# 复制 AOF 文件
cp $REDIS_DIR/appendonly.aof $BACKUP_DIR/appendonly_$DATE.aof

# 压缩
tar -czf $BACKUP_DIR/redis_$DATE.tar.gz -C $BACKUP_DIR dump_$DATE.rdb appendonly_$DATE.aof
rm $BACKUP_DIR/dump_$DATE.rdb $BACKUP_DIR/appendonly_$DATE.aof

# 删除 7 天前的备份
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
```

---

## 常见问题

### Q1: 如何更新应用？

```bash
# 拉取最新代码
git pull origin main

# 安装依赖
pnpm install

# 构建
pnpm run build

# 重启应用
pm2 restart uni-admin-node
```

### Q2: 如何回滚到上一个版本？

```bash
# 查看 Git 历史
git log --oneline

# 回滚到指定版本
git checkout <commit-hash>

# 重新构建和重启
pnpm install
pnpm run build
pm2 restart uni-admin-node
```

### Q3: Redis 连接失败怎么办？

1. 检查 Redis 是否运行：`sudo systemctl status redis-server`
2. 检查防火墙配置
3. 检查 Redis 密码是否正确
4. 查看 Redis 日志：`tail -f /var/log/redis/redis-server.log`

### Q4: MongoDB 连接失败怎么办？

1. 检查 MongoDB 是否运行：`sudo systemctl status mongod`
2. 检查认证信息是否正确
3. 检查网络配置（bindIp）
4. 查看 MongoDB 日志：`tail -f /var/log/mongodb/mongod.log`

### Q5: 如何扩展应用？

**垂直扩展（单机）：**
- 增加 PM2 实例数：`instances: 4`
- 升级服务器配置

**水平扩展（多机）：**
- 使用负载均衡器（Nginx/HAProxy）
- 配置 Redis 集群
- 配置 MongoDB 副本集
- 使用容器编排（Kubernetes）

---

## 性能优化

### 1. Node.js 优化

```bash
# 增加内存限制
NODE_OPTIONS="--max-old-space-size=4096" pm2 start ecosystem.config.js
```

### 2. Redis 优化

```conf
# 禁用持久化（如果可以接受数据丢失）
save ""
appendonly no

# 使用 LRU 淘汰策略
maxmemory-policy allkeys-lru
```

### 3. MongoDB 优化

```javascript
// 创建索引
db.users.createIndex({ phone: 1 }, { unique: true });
db.users.createIndex({ "wechat.openid": 1 }, { sparse: true });

// 使用投影减少数据传输
db.users.find({}, { password: 0, devices: 0 });
```

### 4. Nginx 优化

```nginx
# 启用 gzip 压缩
gzip on;
gzip_types text/plain text/css application/json application/javascript;

# 启用缓存
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=api_cache:10m max_size=1g;
proxy_cache api_cache;
proxy_cache_valid 200 10m;
```

---

## 联系支持

如有问题，请联系：
- 技术支持：support@yourdomain.com
- 文档：https://docs.yourdomain.com
- GitHub Issues：https://github.com/your-org/uni-admin-node/issues
