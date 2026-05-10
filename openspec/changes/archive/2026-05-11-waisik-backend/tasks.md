# Waisik 后台实施任务清单

## 阶段 1：项目基础结构搭建

- [x] 创建 `src/projects/waisik/` 目录结构
- [x] 创建 `config/index.ts` 配置文件（projectName, database, routes.prefix）
- [x] 创建各子目录：models, controllers, services, routes, types

## 阶段 2：数据模型定义

- [x] 创建 `models/Shop.ts` - 店铺模型，包含地理位置字段和 2dsphere 索引
- [x] 创建 `models/ExploreRecord.ts` - 探店笔记模型
- [x] 创建 `models/Category.ts` - 分类模型
- [x] 创建 `models/Favorite.ts` - 收藏模型，添加唯一索引防止重复收藏
- [x] 创建 `models/Like.ts` - 点赞模型，添加唯一索引防止重复点赞
- [x] 创建 `types/shop.types.ts` - 店铺相关类型定义和 Zod 验证 Schema
- [x] 创建 `types/explore-record.types.ts` - 笔记相关类型定义和 Zod 验证 Schema
- [x] 创建 `types/common.types.ts` - 通用类型定义

## 阶段 3：核心服务实现

- [x] 创建 `services/shop.service.ts` - 店铺业务逻辑（CRUD、地理位置查询、统计更新）
- [x] 创建 `services/explore-record.service.ts` - 笔记业务逻辑（CRUD、评分计算）
- [x] 创建 `services/upload.service.ts` - 图片上传服务（本地存储，预留 OSS 接口）
- [x] 创建 `services/location.service.ts` - 地理位置查询服务（基于 MongoDB 2dsphere）
- [x] 创建 `services/favorite.service.ts` - 收藏业务逻辑
- [x] 创建 `services/like.service.ts` - 点赞业务逻辑

## 阶段 4：控制器实现

- [x] 创建 `controllers/shop.controller.ts` - 店铺控制器（列表、详情、创建、更新、删除）
- [x] 创建 `controllers/explore-record.controller.ts` - 笔记控制器
- [x] 创建 `controllers/category.controller.ts` - 分类控制器
- [x] 创建 `controllers/favorite.controller.ts` - 收藏控制器
- [x] 创建 `controllers/like.controller.ts` - 点赞控制器
- [x] 创建 `controllers/user.controller.ts` - 用户信息控制器
- [x] 创建 `controllers/upload.controller.ts` - 上传控制器

## 阶段 5：路由配置

- [x] 创建 `routes/shop.routes.ts` - 店铺路由，配置认证中间件
- [x] 创建 `routes/explore-record.routes.ts` - 笔记路由
- [x] 创建 `routes/category.routes.ts` - 分类路由
- [x] 创建 `routes/favorite.routes.ts` - 收藏路由
- [x] 创建 `routes/like.routes.ts` - 点赞路由
- [x] 创建 `routes/user.routes.ts` - 用户路由
- [x] 创建 `routes/upload.routes.ts` - 上传路由，配置 multer 中间件
- [x] 创建 `routes/index.ts` - 路由入口，注册所有子路由

## 阶段 6：主应用集成

- [x] 在 `src/server.ts` 中添加 Waisik 数据库连接初始化
- [x] 在 `src/routes/index.ts` 中导入并注册 Waisik 路由
- [x] 创建 `public/uploads/waisik/` 目录用于图片存储（如果使用本地存储）
- [x] 更新 `.gitignore` 忽略上传的图片文件

## 阶段 7：数据库优化

- [x] 为 Shop 模型创建地理位置索引（2dsphere）
- [x] 为 Shop 模型创建复合索引（category + status + createdAt）
- [x] 为 ExploreRecord 模型创建复合索引（shop + createdAt）
- [x] 为 ExploreRecord 模型创建复合索引（user + createdAt）
- [x] 为 Favorite 模型创建唯一索引（user + shop）
- [x] 为 Like 模型创建唯一索引（user + targetType + targetId）

## 阶段 8：测试和验证

- [x] 测试店铺 CRUD 接口
- [x] 测试地理位置搜索功能（附近的店铺）
- [x] 测试笔记发布和查询
- [x] 测试收藏和取消收藏
- [x] 测试点赞和取消点赞
- [x] 测试图片上传功能
- [x] 测试分类查询
- [x] 测试用户信息和统计
- [x] 测试认证保护（未登录无法操作）
- [x] 测试权限校验（只能修改自己的内容）
- [x] 验证服务启动正常，数据库连接成功
- [x] 验证所有 API 响应格式符合规范

## 阶段 9：文档和收尾

- [x] 编写 API 文档（可选，使用 Swagger 或 Markdown）
- [x] 添加代码注释（遵循项目注释规范）
- [x] 更新项目 README（如果需要）
- [x] 提交代码并创建 Git commit
