# 认证鉴权系统提案

## 问题陈述

当前多项目统一后台框架缺少认证鉴权系统，无法：
- 验证用户身份（手机号登录、微信小程序登录）
- 管理用户会话和 token 生命周期
- 控制 API 访问权限（全局角色、项目级角色）
- 支持多设备同时在线
- 保护敏感接口免受未授权访问

这导致无法接入真实业务场景，所有 API 都处于开放状态，存在严重安全风险。

## 变更概述

本变更将为系统添加完整的认证鉴权能力，包括：

### 认证方式
- **手机号验证码登录**：发送短信验证码 → 验证 → 生成 token
- **微信小程序登录**：wx.login 获取 code → code2Session 换取 openid → 查找/创建用户 → 生成 token

### Token 管理
- **Access Token**：JWT 格式，15 分钟有效期，包含 userId、globalRole、projectRoles
- **Refresh Token**：存储在 Redis，7 天有效期，支持 token 刷新
- **多设备支持**：同一账号可在多个设备登录，Redis 管理设备列表

### 权限控制
- **全局角色**：user（普通用户）、admin（管理员）、super_admin（超级管理员）
- **项目级角色**：每个项目可独立配置用户角色（如 demo 项目的 viewer/editor/admin）
- **中间件栈**：authenticateToken → requireAuth → requireRole → requireProjectRole

### 安全措施
- JWT Secret 强随机字符串（≥32 字节）
- 验证码限制尝试次数（5 次）和发送频率（60 秒）
- 手机号脱敏显示
- 敏感操作记录日志
- HTTPS 传输、CORS 白名单、Rate Limiting

## 新增能力

本变更将添加以下 8 个核心能力：

1. **jwt-auth**: JWT token 生成、验证和解析
2. **phone-login**: 手机号验证码登录流程
3. **wechat-login**: 微信小程序登录集成
4. **auth-middleware**: 认证和授权中间件栈
5. **redis-manager**: Redis 连接管理和操作封装
6. **user-model**: 共享用户模型（支持多登录方式）
7. **device-management**: 多设备登录管理
8. **token-refresh**: Token 刷新机制

## 实施阶段

### 阶段 1：基础认证（核心功能）
- Redis 连接管理
- 共享 User 模型
- JWT 服务
- 手机号验证码登录
- Token 刷新机制
- 认证中间件

### 阶段 2：小程序登录
- 微信 API 集成
- openid 绑定逻辑
- 小程序登录接口

### 阶段 3：高级功能
- 多设备管理
- 设备踢出功能
- 登录日志记录

## 影响范围

### 新增文件
- `src/shared/redis/`: Redis 管理器
- `src/shared/auth/`: 认证模块（types, services, middlewares, utils）
- `src/shared/models/User.ts`: 共享用户模型
- `src/routes/auth.routes.ts`: 认证路由
- `config/redis.ts`: Redis 配置

### 修改文件
- `src/config/validation.ts`: 添加 Redis 和 JWT 配置验证
- `src/config/default.ts`: 添加 Redis 和认证配置
- `src/server.ts`: 初始化 Redis 连接
- `src/app.ts`: 注册认证路由
- `package.json`: 添加依赖（ioredis, jsonwebtoken, bcrypt, @types/*）

### 依赖项目
- Demo 项目可选择性使用认证中间件保护路由
- 未来新项目可直接使用认证能力

## 成功标准

- ✅ 手机号验证码登录流程完整可用
- ✅ 微信小程序登录流程完整可用
- ✅ Token 刷新机制正常工作
- ✅ 认证中间件正确拦截未授权请求
- ✅ 权限中间件正确验证角色权限
- ✅ 多设备登录管理功能正常
- ✅ Redis 连接稳定，支持优雅关闭
- ✅ 所有认证接口有完整的错误处理
- ✅ TypeScript 类型完整，无编译错误
- ✅ 代码通过构建测试
