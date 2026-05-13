# 环境配置说明

## 配置文件结构

本项目采用标准的 `.env.{environment}.local` 模式管理环境配置，将通用配置和私密配置分离。

### 文件列表

```
# 通用配置（提交到 git）
.env.development        # 开发环境通用配置
.env.production        # 生产环境通用配置

# 私密配置（不提交到 git）
.env.development.local  # 开发环境私密配置
.env.production.local  # 生产环境私密配置

# 配置模板（提交到 git）
.env.development.local.example
.env.production.local.example

# 全局配置（可选）
.env.local             # 跨环境共享的本地配置
.env                   # 全局默认配置
```

## 加载优先级

配置文件按以下顺序加载（后加载的会覆盖先加载的）：

1. **`.env.{environment}.local`** - 环境特定私密配置（优先级最高）
2. **`.env.{environment}`** - 环境特定通用配置
3. **`.env.local`** - 全局本地覆盖配置
4. **`.env`** - 全局默认配置（后备）

例如，在开发环境（`NODE_ENV=development`）：
```
.env.development.local  ← 最高优先级
.env.development
.env.local
.env                    ← 最低优先级
```

## 配置内容划分

### 通用配置文件（`.env.{environment}`）

存储可以公开的、团队共享的配置：

- 服务器配置（端口、模式）
- 数据库连接地址（使用占位符或默认值）
- 功能开关
- 日志级别
- 公开的配置项

**示例：**
```bash
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017
LOG_LEVEL=info
```

### 私密配置文件（`.env.{environment}.local`）

存储敏感信息，不提交到 git：

- JWT_SECRET
- 数据库真实连接字符串（包含用户名密码）
- Redis 密码
- 短信服务密钥
- 微信小程序密钥
- SSL 证书路径

**示例：**
```bash
JWT_SECRET=your-super-secret-jwt-key-at-least-32-characters-long
MONGODB_URI=mongodb://username:password@host:27017/database
REDIS_PASSWORD=your-redis-password
SMS_ACCESS_KEY_ID=your-access-key-id
SMS_ACCESS_KEY_SECRET=your-access-key-secret
```

## 使用指南

### 1. 开发环境设置

首次克隆项目后：

```bash
# 1. 复制模板文件
cp .env.development.local.example .env.development.local

# 2. 编辑 .env.development.local，填入你的本地配置
# 至少需要配置 JWT_SECRET

# 3. 启动开发服务器
pnpm run dev
```

### 2. ngrok 真机测试（小程序开发）

如果需要在真机上测试小程序：

```bash
# 1. 在 .env.development.local 中配置
SERVER_MODE=ngrok

# 2. 启动 ngrok（在一个终端）
pnpm run ngrok

# 3. 复制 ngrok 提供的 HTTPS URL，更新 .env.development.local
PUBLIC_URL=https://your-ngrok-url.ngrok.io

# 4. 启动开发服务器（在另一个终端）
pnpm run dev

# 5. 在小程序开发者工具中配置该域名
```

### 3. 生产环境部署

⚠️ **安全警告**：
- 不要在开发机器上存储生产环境的真实密钥
- 使用密钥管理服务（如 AWS Secrets Manager、Azure Key Vault）
- 通过 CI/CD 流程安全地注入生产环境变量

```bash
# 在生产服务器上：

# 1. 复制模板文件
cp .env.production.local.example .env.production.local

# 2. 填入生产环境的真实配置
# 使用强密码（JWT_SECRET 至少 64 字符）

# 3. 设置文件权限
chmod 600 .env.production.local

# 4. 启动生产服务器
NODE_ENV=production pnpm start
```

## 环境变量说明

### 必需配置

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `NODE_ENV` | 运行环境 | `development` / `test` / `production` |
| `JWT_SECRET` | JWT 密钥（至少 32 字符） | 使用 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` 生成 |
| `MONGODB_URI` | MongoDB 连接地址 | `mongodb://localhost:27017/database` |

### 可选配置

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `PORT` | HTTP 端口 | `3000` |
| `LOG_LEVEL` | 日志级别 | `info` |
| `REDIS_HOST` | Redis 主机 | `localhost` |
| `REDIS_PORT` | Redis 端口 | `6379` |
| `REDIS_PASSWORD` | Redis 密码 | 空 |
| `ENABLE_HTTPS` | 启用 HTTPS | `false` |
| `HTTPS_PORT` | HTTPS 端口 | `3443` |

完整配置项请参考 `.env.*.local.example` 模板文件。

## 最佳实践

### 1. 密钥管理

- **开发环境**：使用弱密码或测试密钥
- **测试环境**：使用测试专用密钥
- **生产环境**：使用强密码（至少 64 字符），通过密钥管理服务管理

### 2. 数据库隔离

不同环境使用不同的数据库：

```bash
# 开发环境
MONGODB_URI=mongodb://localhost:27017/uni-admin-dev

# 生产环境
MONGODB_URI=mongodb://prod-host:27017/uni-admin-prod
```

### 3. Git 安全

确保以下文件已在 `.gitignore` 中：

```gitignore
.env.local
.env.*.local
.env.development.local
.env.production.local
```

### 4. 团队协作

- 提交 `.env.{environment}` 通用配置文件
- 提交 `.env.*.local.example` 模板文件
- 不提交 `.env.*.local` 私密配置文件
- 在团队文档中说明必需的配置项

### 5. CI/CD 集成

在 CI/CD 流程中，通过环境变量注入配置：

```yaml
# GitHub Actions 示例
env:
  NODE_ENV: production
  JWT_SECRET: ${{ secrets.JWT_SECRET }}
  MONGODB_URI: ${{ secrets.MONGODB_URI }}
  REDIS_PASSWORD: ${{ secrets.REDIS_PASSWORD }}
```

## 故障排查

### 问题：ZodError - JWT_SECRET 未定义

**原因**：未创建 `.env.{environment}.local` 文件或未配置 `JWT_SECRET`

**解决**：
```bash
cp .env.development.local.example .env.development.local
# 编辑文件，设置 JWT_SECRET
```

### 问题：配置未生效

**检查**：
1. 确认 `NODE_ENV` 环境变量设置正确
2. 确认配置文件名称正确（注意 `.local` 后缀）
3. 检查配置加载顺序和优先级
4. 重启开发服务器

### 问题：生产环境配置泄露

**预防**：
1. 检查 `.gitignore` 配置
2. 使用 `git status` 确认未跟踪私密文件
3. 如已提交，立即更换所有密钥并使用 `git filter-branch` 清理历史

## 参考资料

- [dotenv 文档](https://github.com/motdotla/dotenv)
- [Twelve-Factor App - Config](https://12factor.net/config)
- [OWASP - Secure Configuration](https://owasp.org/www-project-top-ten/)
