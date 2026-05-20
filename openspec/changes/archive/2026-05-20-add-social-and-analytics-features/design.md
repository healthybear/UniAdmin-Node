## Context

Waisik 探店小程序目前已有基础的店铺、笔记、收藏、点赞功能，采用 Node.js + Express + TypeScript + MongoDB 技术栈，支持多项目数据库隔离。现需要添加社交互动和数据分析能力，包括评论、关注、推荐、搜索、通知、举报、统计等功能。

**当前架构：**
- 后端：Express + TypeScript，路由前缀 `/api/v1/waisik/`
- 数据库：MongoDB（项目独立数据库 `waisik_db`）
- 缓存：Redis（会话管理、令牌存储）
- 认证：JWT + 短信验证码 + 微信小程序登录
- 代码结构：`src/projects/waisik/` 下按 models、controllers、services、routes 组织

**约束：**
- 必须保持与现有代码风格一致
- 所有新增代码必须包含中文注释
- 使用 TypeScript 严格模式
- 错误处理使用 BusinessError 统一封装
- API 响应使用 successResponse/errorResponse 统一格式

## Goals / Non-Goals

**Goals:**
- 实现完整的社交互动功能（评论、关注、通知）
- 提供内容发现能力（推荐、搜索）
- 建立内容安全机制（举报审核）
- 提供三维度数据统计分析（个人、全局、店铺）
- 统计数据通过定时任务预计算并缓存，保证查询性能
- 所有功能支持小程序端调用

**Non-Goals:**
- 不实现优惠券系统（无商家对接）
- 不实现实时推送（使用轮询获取通知）
- 不实现复杂的推荐算法（使用简单的排序和筛选）
- 不实现 Elasticsearch（使用 MongoDB Text Index）
- 不实现图片内容审核（仅支持用户举报）

## Decisions

### 1. 评论系统设计

**决策：** 使用单表存储评论和回复，通过 `parentComment` 字段区分层级

**理由：**
- 简化数据模型，避免多表关联
- 支持二级评论（评论 + 回复），满足小程序场景
- 查询性能可接受（通过索引优化）

**替代方案：**
- 方案 A：评论和回复分两个表 → 增加复杂度，查询需要 JOIN
- 方案 B：支持无限层级嵌套 → 小程序场景不需要，增加前端渲染复杂度

**数据模型：**
```typescript
Comment {
  _id
  record: ObjectId → ExploreRecord
  user: ObjectId → User
  content: String
  parentComment: ObjectId? // null = 一级评论，有值 = 回复
  replyTo: ObjectId? // 回复给谁（用于 @ 显示）
  likeCount: Number
  status: enum (published/deleted)
  createdAt, updatedAt
}
```

**索引：**
- `{ record: 1, createdAt: -1 }` - 查询笔记的评论列表
- `{ parentComment: 1, createdAt: -1 }` - 查询评论的回复列表
- `{ user: 1, createdAt: -1 }` - 查询用户的评论历史

---

### 2. 关注系统设计

**决策：** 使用独立的 Follow 表存储关注关系，User 表冗余计数字段

**理由：**
- Follow 表记录关注关系，支持查询粉丝列表、关注列表
- User 表冗余 followerCount、followingCount，避免每次都聚合计算
- 通过唯一索引防止重复关注

**数据模型：**
```typescript
Follow {
  _id
  follower: ObjectId → User // 粉丝（谁关注）
  following: ObjectId → User // 关注对象（被谁关注）
  createdAt
}

User {
  // 新增字段
  followerCount: Number // 粉丝数
  followingCount: Number // 关注数
  recordCount: Number // 笔记数
}
```

**索引：**
- `{ follower: 1, following: 1 }` - 唯一索引，防止重复关注
- `{ following: 1, createdAt: -1 }` - 查询某人的粉丝列表
- `{ follower: 1, createdAt: -1 }` - 查询某人的关注列表

**计数同步策略：**
- 关注时：Follow +1，following.followerCount +1，follower.followingCount +1
- 取消关注时：Follow -1，following.followerCount -1，follower.followingCount -1
- 使用事务保证一致性（MongoDB 4.0+ 支持）

---

### 3. 推荐/发现系统设计

**决策：** 使用多种排序策略组合，不引入复杂推荐算法

**理由：**
- 小程序场景数据量不大，简单排序即可满足需求
- 避免引入机器学习框架，降低系统复杂度
- 后续可根据数据量和需求迭代优化

**推荐策略：**
1. **关注动态**：查询关注用户的最新笔记，按时间倒序
2. **附近内容**：基于地理位置（2dsphere 索引），按距离排序
3. **热门内容**：按点赞数、收藏数、评论数综合排序
4. **最新笔记**：按创建时间倒序
5. **个性化推荐**：基于用户浏览历史的分类偏好（简单实现）

**接口设计：**
- `GET /explore/feed` - 综合推荐流（混合多种策略）
- `GET /explore/following` - 关注动态
- `GET /explore/nearby` - 附近内容
- `GET /explore/hot` - 热门内容
- `GET /explore/latest` - 最新笔记

---

### 4. 搜索功能设计

**决策：** 使用 MongoDB Text Index 实现全文搜索

**理由：**
- 无需引入 Elasticsearch，降低运维成本
- MongoDB Text Index 支持中文分词，满足基本搜索需求
- 适合中小规模数据（< 100 万条记录）

**替代方案：**
- Elasticsearch：功能强大但增加系统复杂度，适合大规模数据

**实现方案：**
```typescript
// Shop 模型添加 Text Index
shopSchema.index({ name: 'text', address: 'text', description: 'text' });

// ExploreRecord 模型添加 Text Index
exploreRecordSchema.index({ 
  content: 'text', 
  restaurantName: 'text', 
  foodName: 'text',
  tags: 'text'
});

// User 模型添加 Text Index
userSchema.index({ nickname: 'text' });
```

**搜索接口：**
- `GET /search?q=xxx&type=shop|record|user` - 全局搜索
- `GET /search/shops?keyword=xxx` - 搜索店铺
- `GET /search/records?keyword=xxx` - 搜索笔记
- `GET /search/users?keyword=xxx` - 搜索用户

---

### 5. 通知系统设计

**决策：** 使用数据库存储通知，客户端轮询获取

**理由：**
- 小程序不支持 WebSocket 长连接（或支持有限）
- 轮询方式简单可靠，适合低频通知场景
- 避免引入消息队列，降低系统复杂度

**替代方案：**
- WebSocket 实时推送：小程序支持有限，增加复杂度
- 微信模板消息：需要用户授权，有频率限制

**通知触发时机：**
- 点赞笔记 → 通知笔记作者
- 评论笔记 → 通知笔记作者
- 回复评论 → 通知被回复者
- 关注用户 → 通知被关注者

**数据模型：**
```typescript
Notification {
  _id
  recipient: ObjectId → User // 接收者
  sender: ObjectId → User // 发送者
  type: enum (like_record, comment_record, reply_comment, follow, system)
  relatedRecord: ObjectId? // 相关笔记
  relatedComment: ObjectId? // 相关评论
  content: String // 通知内容
  isRead: Boolean
  createdAt
}
```

**索引：**
- `{ recipient: 1, isRead: 1, createdAt: -1 }` - 查询未读通知

**优化策略：**
- 通知保留 30 天，定期清理过期数据
- 同一用户对同一笔记的多次点赞，只保留最新一条通知（去重）

---

### 6. 举报审核系统设计

**决策：** 使用独立的 Report 表存储举报记录，管理员手动审核

**理由：**
- 小程序场景举报量不大，人工审核可控
- 避免引入自动审核算法（图片识别、文本审核），降低成本
- 支持举报笔记、评论、用户三种类型

**数据模型：**
```typescript
Report {
  _id
  reporter: ObjectId → User // 举报人
  targetType: enum (record, comment, user)
  targetId: ObjectId // 被举报对象 ID
  reason: enum (spam, inappropriate, fake, other)
  description: String // 详细说明
  status: enum (pending, processing, resolved, rejected)
  handler: ObjectId → Admin? // 处理人
  handleResult: String? // 处理结果
  createdAt, updatedAt
}
```

**审核流程：**
1. 用户提交举报 → status = pending
2. 管理员审核 → status = processing
3. 处理完成 → status = resolved（删除内容/封禁用户）或 rejected（驳回举报）

---

### 7. 统计分析系统设计

**决策：** 使用定时任务预计算统计数据，缓存到 MongoDB + Redis

**理由：**
- 统计数据计算量大，实时聚合会影响性能
- 每天凌晨 3:00 计算一次，满足数据时效性要求
- MongoDB 存储历史统计数据，Redis 缓存最新数据

**架构设计：**
```
定时任务（node-cron）
    ↓ 每天凌晨 3:00
聚合计算（MongoDB Aggregation Pipeline）
    ↓
存储到 MongoDB（UserStats, PlatformStats, ShopStats）
    ↓
缓存到 Redis（7 天过期）
    ↓
API 查询（优先读 Redis，降级读 MongoDB）
```

**三维度统计：**

1. **个人统计（UserStats）**
   - 探店概览：总次数、总消费、平均评分、获赞数
   - 探店趋势：最近 6 个月的笔记数、消费金额（折线图）
   - 分类偏好：各分类的探店次数占比（饼图）
   - 消费分析：不同价格区间的探店次数（柱状图）
   - 评分分布：1-5 星的评分次数（柱状图）
   - 热门店铺：去过最多的店铺 Top 10
   - 地图热力图：探店地理分布
   - 时间热力图：一周探店时间分布
   - 标签云：最常用的标签

2. **全局统计（PlatformStats）**
   - 平台概览：总用户数、活跃用户数、总店铺数、总笔记数
   - 增长趋势：最近 12 个月的用户、笔记、店铺增长（折线图）
   - 热门分类：各分类的店铺数、笔记数排行
   - 热门店铺：按热度排序的店铺 Top 50
   - 热门笔记：按热度排序的笔记 Top 50
   - 活跃用户：按影响力排序的用户 Top 50
   - 城市分布：各城市的店铺数、笔记数
   - 价格分布：全平台的消费价格分布
   - 热门标签：使用最多的标签

3. **店铺统计（ShopStats）**
   - 店铺概览：总笔记数、总浏览量、总点赞数、平均评分
   - 趋势数据：最近 12 个月的笔记数、浏览量、点赞数（折线图）
   - 评分趋势：最近 12 个月的平均评分变化（折线图）
   - 评分分布：1-5 星的评分次数占比（柱状图）
   - 热门笔记：该店铺的热门笔记 Top 10
   - 活跃用户：来这家店最多的用户 Top 10
   - 标签云：该店铺的标签分布
   - 消费分布：该店铺的消费价格分布
   - 时间分布：什么时候来的人最多（早中晚夜）
   - 周分布：一周哪天来的人最多

**定时任务实现：**
```typescript
// src/shared/jobs/stats-calculator.job.ts
import cron from 'node-cron';

export function scheduleStatsCalculation() {
  // 每天凌晨 3:00 执行
  cron.schedule('0 3 * * *', async () => {
    await calculateUserStats(); // 计算个人统计
    await calculatePlatformStats(); // 计算全局统计
    await calculateShopStats(); // 计算店铺统计
    await cleanExpiredCache(); // 清理过期缓存
  });
}
```

**缓存策略：**
- Redis Key 格式：`stats:user:{userId}`, `stats:platform`, `stats:shop:{shopId}`
- 过期时间：7 天
- 降级策略：Redis 不可用时，直接读 MongoDB

---

### 8. 数据模型扩展

**User 模型扩展：**
```typescript
// 新增字段
followerCount: Number // 粉丝数
followingCount: Number // 关注数
recordCount: Number // 笔记数
```

**ExploreRecord 模型扩展：**
```typescript
// 新增字段
commentCount: Number // 评论数
viewCount: Number // 浏览量
```

**Shop 模型扩展：**
```typescript
// 新增字段
viewCount: Number // 浏览量
```

---

## Risks / Trade-offs

### 1. 统计数据时效性

**风险：** 统计数据每天凌晨 3:00 计算一次，白天的数据不是实时的

**缓解：**
- 对于关键指标（如笔记数、点赞数），可以在详情页实时查询
- 统计页面显示"数据更新时间"，告知用户数据非实时
- 后续可根据需求调整计算频率（如每小时一次）

---

### 2. MongoDB Text Index 搜索性能

**风险：** 数据量增长后，Text Index 搜索性能可能下降

**缓解：**
- 监控搜索查询性能，设置慢查询告警
- 数据量超过 100 万条后，考虑迁移到 Elasticsearch
- 优化搜索查询：限制返回结果数量（如最多 100 条）

---

### 3. 关注动态查询性能

**风险：** 用户关注数量多时，查询关注动态需要 JOIN 多个用户的笔记

**缓解：**
- 限制关注数量上限（如最多关注 1000 人）
- 使用分页查询，每次只加载 20 条
- 关注动态可以缓存到 Redis（5 分钟过期）

---

### 4. 通知数据膨胀

**风险：** 通知数据随时间增长，影响查询性能和存储成本

**缓解：**
- 通知保留 30 天，定期清理过期数据
- 已读通知可以定期归档或删除
- 使用 TTL 索引自动删除过期通知

---

### 5. 评论嵌套层级

**风险：** 当前设计只支持二级评论（评论 + 回复），用户可能期望更多层级

**缓解：**
- 小程序场景二级评论已足够，避免过度设计
- 前端 UI 可以通过 @ 显示回复关系，弥补层级限制
- 后续如有需求，可以调整数据模型支持多层级

---

### 6. 举报审核人力成本

**风险：** 举报量增长后，人工审核成本高

**缓解：**
- 初期人工审核，积累数据后可以训练自动审核模型
- 对于明显的垃圾内容（如重复举报多次），可以自动隐藏
- 引入用户信用体系，降低恶意举报

---

## Migration Plan

### 阶段 1：数据库迁移

1. 创建新的 Collection：Comment, Follow, Notification, Report, UserStats, PlatformStats, ShopStats
2. 为现有 Collection 添加 Text Index：Shop, ExploreRecord, User
3. 为 User、ExploreRecord、Shop 模型添加新字段（使用默认值 0）

### 阶段 2：代码部署

1. 部署新的 Model、Controller、Service、Routes 文件
2. 部署定时任务（初次运行手动触发，计算历史统计数据）
3. 验证 API 接口可用性

### 阶段 3：数据初始化

1. 手动触发一次统计计算，生成初始统计数据
2. 为现有用户计算 followerCount、followingCount、recordCount
3. 为现有笔记计算 commentCount、viewCount

### 阶段 4：监控和优化

1. 监控新接口的性能和错误率
2. 监控 MongoDB 和 Redis 的资源使用情况
3. 根据实际使用情况优化查询和索引

### 回滚策略

- 新功能独立部署，不影响现有功能
- 如有问题，可以通过路由配置禁用新接口
- 数据库迁移使用非破坏性操作（只增不改），可以安全回滚

---

## Open Questions

1. **搜索热词统计**：是否需要记录用户的搜索历史，用于生成热门搜索词？
   - 如果需要，需要新增 SearchLog 表
   - 涉及用户隐私，需要明确数据保留策略

2. **通知推送方式**：是否需要接入微信模板消息，实现主动推送？
   - 需要用户授权，有频率限制
   - 需要申请微信小程序模板消息权限

3. **统计数据导出**：是否需要支持统计数据导出（如 Excel、PDF）？
   - 如果需要，需要引入导出库（如 exceljs）
   - 需要设计导出接口和权限控制

4. **评论审核**：是否需要对评论内容进行敏感词过滤？
   - 如果需要，需要引入敏感词库和过滤算法
   - 可以使用第三方服务（如腾讯云内容安全）

5. **地理位置精度**：统计分析中的地图热力图，是否需要精确到具体店铺位置？
   - 当前设计基于笔记的 location 字段
   - 如果笔记没有 location，可以使用店铺的 location
