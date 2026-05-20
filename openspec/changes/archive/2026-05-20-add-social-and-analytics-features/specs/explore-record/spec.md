## MODIFIED Requirements

### Requirement: 探店笔记模型扩展统计字段

系统 SHALL 在 ExploreRecord 模型中新增评论数和浏览量字段，用于社交互动和统计分析。

**原有字段保持不变，新增以下字段：**

- `commentCount`: Number，评论数（默认 0）
- `viewCount`: Number，浏览量（默认 0）

#### Scenario: 用户评论笔记时更新计数
- **WHEN** 用户对笔记发表评论
- **THEN** 系统将笔记的 commentCount +1

#### Scenario: 用户删除评论时更新计数
- **WHEN** 用户删除笔记的评论
- **THEN** 系统将笔记的 commentCount -1

#### Scenario: 用户查看笔记详情时更新浏览量
- **WHEN** 用户查看笔记详情
- **THEN** 系统将笔记的 viewCount +1

#### Scenario: 查询笔记信息时返回统计数据
- **WHEN** 查询笔记信息
- **THEN** 系统返回的笔记信息包含 commentCount、viewCount 字段

---

### Requirement: 探店笔记模型数据结构更新

系统 SHALL 更新 ExploreRecord Schema，添加统计字段的定义和索引。

**更新后的 Schema 片段：**

```typescript
{
  // ... 原有字段 ...
  
  // 统计字段（新增）
  commentCount: {
    type: Number,
    default: 0,
    min: 0
  },
  viewCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // ... 其他字段 ...
}

// 新增索引
exploreRecordSchema.index({ viewCount: -1 });    // 按浏览量排序
exploreRecordSchema.index({ commentCount: -1 }); // 按评论数排序
```

#### Scenario: 统计字段默认值
- **WHEN** 创建新笔记
- **THEN** 系统将 commentCount、viewCount 初始化为 0

#### Scenario: 统计字段非负约束
- **WHEN** 更新统计字段
- **THEN** 系统确保字段值 >= 0，不允许负数

---

### Requirement: 热度计算优化

系统 SHALL 在计算笔记热度时，将新增的 commentCount 和 viewCount 纳入计算公式。

**热度计算公式：**
```
热度分数 = likeCount × 3 + commentCount × 2 + favoriteCount × 2 + viewCount × 0.1
```

#### Scenario: 计算笔记热度
- **WHEN** 查询热门笔记列表
- **THEN** 系统按热度分数排序，热度分数综合考虑点赞数、评论数、收藏数、浏览量

#### Scenario: 热门笔记排序
- **WHEN** 用户查看热门笔记
- **THEN** 系统返回按热度分数倒序排列的笔记列表

---

### Requirement: 浏览量统计策略

系统 SHALL 实现浏览量统计，避免重复计数和刷量行为。

#### Scenario: 首次查看笔记
- **WHEN** 用户首次查看某条笔记详情
- **THEN** 系统将笔记的 viewCount +1

#### Scenario: 短时间内重复查看
- **WHEN** 用户在 5 分钟内重复查看同一笔记
- **THEN** 系统不增加 viewCount（通过 Redis 缓存用户查看记录）

#### Scenario: 未登录用户查看
- **WHEN** 未登录用户查看笔记详情
- **THEN** 系统增加 viewCount，但不记录用户查看历史

#### Scenario: 作者查看自己的笔记
- **WHEN** 笔记作者查看自己的笔记
- **THEN** 系统不增加 viewCount

---

### Requirement: 数据迁移

系统 SHALL 为现有笔记添加统计字段的默认值。

#### Scenario: 迁移现有笔记数据
- **WHEN** 系统部署新版本
- **THEN** 为所有现有笔记添加 commentCount = 0、viewCount = 0

#### Scenario: 初始化现有笔记的评论数
- **WHEN** 数据迁移时
- **THEN** 如果已有 Comment 表数据，系统统计每条笔记的评论数量，更新 commentCount 字段

#### Scenario: 浏览量初始值
- **WHEN** 数据迁移时
- **THEN** 所有现有笔记的 viewCount 初始化为 0（历史浏览量无法追溯）

---

### Requirement: API 响应格式更新

系统 SHALL 在笔记列表和详情接口的响应中包含新增的统计字段。

#### Scenario: 笔记列表响应
- **WHEN** 查询笔记列表
- **THEN** 每条笔记数据包含 commentCount、viewCount 字段

#### Scenario: 笔记详情响应
- **WHEN** 查询笔记详情
- **THEN** 笔记数据包含 commentCount、viewCount 字段

#### Scenario: 统计数据实时性
- **WHEN** 用户查看笔记统计数据
- **THEN** 系统返回的 commentCount 和 viewCount 是最新值（不缓存）
