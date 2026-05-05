# Claude 项目指令

## 语言偏好

**请始终使用中文与用户交流。**

所有回复、说明、代码注释、文档都应使用中文。

## 项目概述

这是一个基于 Node.js + Express + TypeScript 的后端管理系统，支持多项目数据库隔离。

## 技术栈

- **运行时**: Node.js
- **框架**: Express
- **语言**: TypeScript
- **数据库**: MongoDB (多项目隔离)
- **缓存**: Redis (会话管理、令牌存储)
- **认证**: JWT + 短信验证码 + 微信小程序登录
- **包管理**: pnpm

## 开发规范

- 使用 TypeScript 严格模式
- 遵循现有代码风格和目录结构
- 错误处理使用 BusinessError 统一封装
- API 响应使用 successResponse/errorResponse 统一格式
- 所有异步操作使用 async/await
- 中间件使用 asyncHandler 包装以处理异常

## 项目结构

```
src/
├── shared/           # 共享模块
│   ├── auth/        # 认证授权系统
│   ├── database/    # 数据库管理
│   ├── middlewares/ # 中间件
│   ├── models/      # 数据模型
│   └── utils/       # 工具函数
├── controllers/     # 控制器
├── routes/          # 路由
└── app.ts          # 应用入口
```

## 注意事项

- 修改代码前先阅读相关文件了解现有实现
- 保持与现有代码风格一致
- 重要变更需要更新相关文档
- 提交前确保 TypeScript 编译通过
