## 1. 项目初始化

- [x] 1.1 初始化 package.json，配置项目基本信息
- [x] 1.2 安装核心依赖：express、mongoose、typescript、@types/node、@types/express
- [x] 1.3 安装工具依赖：zod、winston、winston-daily-rotate-file、dotenv、cors、helmet、compression
- [x] 1.4 安装开发依赖：nodemon、tsx、@types/cors、@types/compression
- [x] 1.5 配置 tsconfig.json，设置编译选项
- [x] 1.6 配置 nodemon.json，设置热重载
- [x] 1.7 创建 .gitignore 文件，忽略 node_modules、logs、.env 等
- [x] 1.8 创建 .env.example 文件，提供环境变量模板

## 2. 目录结构搭建

- [x] 2.1 创建 src/ 主目录
- [x] 2.2 创建 src/config/ 配置目录
- [x] 2.3 创建 src/shared/ 共享层目录
- [x] 2.4 创建 src/shared/middlewares/ 中间件目录
- [x] 2.5 创建 src/shared/utils/ 工具函数目录
- [x] 2.6 创建 src/shared/types/ 类型定义目录
- [x] 2.7 创建 src/shared/constants/ 常量定义目录
- [x] 2.8 创建 src/shared/errors/ 错误类目录
- [x] 2.9 创建 src/projects/ 项目模块目录
- [x] 2.10 创建 src/types/ 全局类型声明目录
- [x] 2.11 创建 logs/ 日志目录

## 3. 配置管理实现

- [ ] 3.1 实现 config/validation.ts，定义 Zod 环境变量验证 schema
- [ ] 3.2 实现 config/default.ts，定义默认配置
- [ ] 3.3 实现 config/development.ts，定义开发环境配置
- [ ] 3.4 实现 config/production.ts，定义生产环境配置
- [ ] 3.5 实现 config/index.ts，根据 NODE_ENV 加载配置并验证

## 4. 共享层 - 类型定义

- [ ] 4.1 实现 shared/types/response.ts，定义 ApiResponse、PaginatedResponse、ErrorResponse 类型
- [ ] 4.2 实现 shared/types/common.ts，定义通用类型
- [ ] 4.3 实现 shared/types/error.ts，定义错误相关类型

## 5. 共享层 - 常量定义

- [ ] 5.1 实现 shared/constants/httpStatus.ts，定义 HTTP 状态码常量
- [ ] 5.2 实现 shared/constants/errorCodes.ts，定义业务错误码常量（通用、用户、订单等模块）

## 6. 共享层 - 错误类

- [ ] 6.1 实现 shared/errors/BusinessError.ts，定义自定义业务错误类

## 7. 共享层 - 工具函数

- [ ] 7.1 实现 shared/utils/response.ts，定义 ResponseUtil 类（success、paginated、error 方法）
- [ ] 7.2 实现 shared/utils/asyncHandler.ts，实现异步错误捕获包装函数
- [ ] 7.3 实现 shared/utils/logger.ts，配置 Winston 日志系统（文件分割、敏感信息脱敏）
- [ ] 7.4 实现 shared/utils/database.ts，实现 DatabaseManager 类（连接管理、优雅关闭）

## 8. 共享层 - 中间件

- [ ] 8.1 实现 shared/middlewares/logger.ts，实现请求日志中间件
- [ ] 8.2 实现 shared/middlewares/errorHandler.ts，实现全局错误处理中间件
- [ ] 8.3 实现 shared/middlewares/notFound.ts，实现 404 处理中间件
- [ ] 8.4 实现 shared/middlewares/sanitizer.ts，实现敏感信息脱敏中间件（可选）

## 9. Express 应用配置

- [ ] 9.1 实现 src/app.ts，创建 Express 应用实例
- [ ] 9.2 配置全局中间件：helmet、cors、compression、express.json、express.urlencoded
- [ ] 9.3 配置请求体大小限制（100kb）
- [ ] 9.4 配置日志中间件
- [ ] 9.5 预留路由注册位置
- [ ] 9.6 配置 404 和错误处理中间件

## 10. 服务器启动

- [ ] 10.1 实现 src/server.ts，启动 HTTP 服务器
- [ ] 10.2 监听进程退出信号（SIGINT、SIGTERM），实现优雅关闭
- [ ] 10.3 添加启动日志输出

## 11. 示例项目 - Demo 模块结构

- [ ] 11.1 创建 projects/demo/ 目录
- [ ] 11.2 创建 projects/demo/routes/ 路由目录
- [ ] 11.3 创建 projects/demo/controllers/ 控制器目录
- [ ] 11.4 创建 projects/demo/services/ 服务层目录
- [ ] 11.5 创建 projects/demo/models/ 模型目录
- [ ] 11.6 创建 projects/demo/validators/ 验证器目录
- [ ] 11.7 创建 projects/demo/types/ 类型定义目录
- [ ] 11.8 创建 projects/demo/constants/ 常量目录
- [ ] 11.9 创建 projects/demo/config/ 配置目录

## 12. 示例项目 - 数据库配置

- [ ] 12.1 实现 projects/demo/config/database.ts，配置 demo 项目数据库连接
- [ ] 12.2 在 config/default.ts 中添加 demo 项目的数据库配置
- [ ] 12.3 在 .env.example 中添加 DEMO_MONGODB_URI 环境变量示例

## 13. 示例项目 - 健康检查功能

- [ ] 13.1 实现 projects/demo/controllers/health.controller.ts，实现健康检查逻辑
- [ ] 13.2 实现 projects/demo/routes/health.routes.ts，定义健康检查路由
- [ ] 13.3 在 projects/demo/routes/index.ts 中注册健康检查路由

## 14. 示例项目 - 用户模块（示例）

- [ ] 14.1 实现 projects/demo/models/user.model.ts，定义 User Schema 和 Model
- [ ] 14.2 实现 projects/demo/types/user.types.ts，定义用户相关类型
- [ ] 14.3 实现 projects/demo/validators/user.validator.ts，定义用户参数验证 Zod schema
- [ ] 14.4 实现 projects/demo/services/user.service.ts，实现用户业务逻辑（CRUD）
- [ ] 14.5 实现 projects/demo/controllers/user.controller.ts，实现用户控制器
- [ ] 14.6 实现 projects/demo/routes/user.routes.ts，定义 RESTful 用户路由
- [ ] 14.7 在 projects/demo/routes/index.ts 中注册用户路由

## 15. 路由注册

- [ ] 15.1 在 src/app.ts 中导入 demo 项目路由
- [ ] 15.2 注册 demo 项目路由：app.use('/api/v1/demo', demoRouter)
- [ ] 15.3 注册无版本号路由（兼容）：app.use('/api/demo', demoRouter)

## 16. 环境变量配置

- [ ] 16.1 创建 .env 文件，配置开发环境变量
- [ ] 16.2 配置 NODE_ENV=development
- [ ] 16.3 配置 PORT=3000
- [ ] 16.4 配置 DEMO_MONGODB_URI（本地或云端 MongoDB）

## 17. 测试验证

- [ ] 17.1 启动服务器，验证无错误
- [ ] 17.2 测试健康检查接口：GET /health
- [ ] 17.3 测试健康检查接口（带版本）：GET /api/v1/health
- [ ] 17.4 测试用户列表接口：GET /api/v1/demo/users
- [ ] 17.5 测试创建用户接口：POST /api/v1/demo/users
- [ ] 17.6 测试获取单个用户：GET /api/v1/demo/users/:id
- [ ] 17.7 测试更新用户：PUT /api/v1/demo/users/:id
- [ ] 17.8 测试删除用户：DELETE /api/v1/demo/users/:id
- [ ] 17.9 测试参数验证错误响应
- [ ] 17.10 测试 404 错误响应
- [ ] 17.11 验证日志文件正常生成（logs/error.log、logs/combined.log）
- [ ] 17.12 验证敏感信息脱敏功能
- [ ] 17.13 验证数据库连接状态

## 18. 文档完善

- [ ] 18.1 创建 README.md，说明项目结构、启动方式、API 文档
- [ ] 18.2 在 README.md 中添加新项目接入指南
- [ ] 18.3 在 README.md 中添加环境变量说明
- [ ] 18.4 添加 package.json scripts：dev、build、start
