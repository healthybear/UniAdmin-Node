## Why

探店小程序目前只有基础的店铺、笔记、收藏、点赞功能，缺少社交互动和数据分析能力。用户无法评论笔记、关注其他用户、搜索内容，也看不到自己的探店统计。这导致用户粘性低、内容发现困难、缺乏成就感。添加社交和分析功能可以提升用户活跃度和留存率。

## What Changes

- 新增评论系统，支持对探店笔记发表评论和回复
- 新增关注系统，用户可以关注其他用户并查看关注动态
- 新增推荐/发现功能，提供个性化内容推荐和热门内容
- 新增全局搜索功能，支持搜索店铺、笔记、用户
- 新增通知系统，推送点赞、评论、关注等互动通知
- 新增举报审核系统，支持用户举报不当内容
- 新增统计分析功能，提供个人、全局、店铺三个维度的数据可视化分析（折线图、柱状图、饼图、热力图等）
- 新增定时任务，每天凌晨计算统计数据并缓存

## Capabilities

### New Capabilities

- `comment-system`: 评论和回复功能，支持对探店笔记发表评论、回复评论、评论点赞
- `follow-system`: 关注功能，用户可以关注/取消关注其他用户，查看粉丝和关注列表
- `content-discovery`: 内容推荐和发现，提供综合推荐流、关注动态、附近内容、热门内容
- `global-search`: 全局搜索功能，支持搜索店铺、笔记、用户，提供热门搜索词
- `notification-system`: 通知系统，推送点赞、评论、关注等互动通知
- `report-moderation`: 举报和审核系统，用户可以举报不当内容，管理员可以审核处理
- `analytics-statistics`: 统计分析系统，提供个人、全局、店铺三个维度的数据统计和可视化

### Modified Capabilities

- `user-profile`: 用户模型需要扩展，增加粉丝数、关注数、笔记数等统计字段
- `explore-record`: 探店笔记模型需要扩展，增加评论数、浏览量等统计字段

## Impact

**数据库影响：**
- 新增 7 个 MongoDB Collection：Comment, Follow, Notification, Report, UserStats, PlatformStats, ShopStats
- 修改 User 模型：增加 followerCount, followingCount, recordCount 字段
- 修改 ExploreRecord 模型：增加 commentCount, viewCount 字段
- 修改 Shop 模型：增加 viewCount 字段

**API 影响：**
- 新增约 40+ 个 REST API 接口
- 所有接口遵循现有的 `/api/v1/waisik/` 路由前缀

**性能影响：**
- 统计数据通过定时任务（每天凌晨 3:00）预计算并缓存到 Redis
- 搜索功能使用 MongoDB Text Index，中小规模数据性能可接受
- 推荐算法基于简单的排序和筛选，不涉及复杂的机器学习

**依赖影响：**
- 需要 Redis 用于缓存统计数据和会话管理（已有）
- 需要 node-cron 用于定时任务调度（新增依赖）
- 需要 MongoDB Text Index 用于全文搜索（配置变更）

**代码影响：**
- 新增 7 个 Model 文件
- 新增 7 个 Controller 文件
- 新增 7 个 Service 文件
- 新增 7 个 Routes 文件
- 新增 1 个 Job 文件（定时任务）
- 修改 2 个现有 Model 文件
