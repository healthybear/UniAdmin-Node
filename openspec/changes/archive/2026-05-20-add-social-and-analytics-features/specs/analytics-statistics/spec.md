## ADDED Requirements

### Requirement: 系统每天定时计算统计数据

系统 SHALL 使用定时任务（node-cron）每天凌晨 3:00 自动计算个人、全局、店铺三个维度的统计数据，并缓存到 MongoDB 和 Redis。

#### Scenario: 定时任务执行
- **WHEN** 每天凌晨 3:00 到达
- **THEN** 系统自动执行统计计算任务

#### Scenario: 计算个人统计
- **WHEN** 定时任务执行时
- **THEN** 系统为所有活跃用户（最近 30 天有探店记录）计算个人统计数据

#### Scenario: 计算全局统计
- **WHEN** 定时任务执行时
- **THEN** 系统计算平台全局统计数据

#### Scenario: 计算店铺统计
- **WHEN** 定时任务执行时
- **THEN** 系统为所有店铺计算统计数据

#### Scenario: 缓存统计数据
- **WHEN** 统计数据计算完成
- **THEN** 系统将数据保存到 MongoDB，并缓存到 Redis（7 天过期）

#### Scenario: 定时任务失败
- **WHEN** 定时任务执行过程中发生错误
- **THEN** 系统记录错误日志，发送告警通知

---

### Requirement: 用户可以查看个人探店概览

系统 SHALL 提供个人探店概览接口，展示用户的总探店次数、总消费金额、平均评分、获赞总数等基础统计数据。

#### Scenario: 查看个人概览
- **WHEN** 用户查看个人探店概览
- **THEN** 系统返回总探店次数、总消费金额、平均评分、获赞总数、获评论总数、被收藏总数

#### Scenario: 新用户查看概览
- **WHEN** 新用户（无探店记录）查看概览
- **THEN** 系统返回所有统计数据为 0

#### Scenario: 查看他人的概览
- **WHEN** 用户查看他人的探店概览
- **THEN** 系统返回该用户的公开统计数据

---

### Requirement: 用户可以查看探店趋势

系统 SHALL 提供探店趋势接口，展示用户最近 6 个月的探店次数和消费金额变化趋势，用于绘制折线图。

#### Scenario: 查看探店趋势
- **WHEN** 用户查看探店趋势
- **THEN** 系统返回最近 6 个月的月度数据（月份、笔记数、消费金额）

#### Scenario: 数据不足 6 个月
- **WHEN** 用户注册时间不足 6 个月
- **THEN** 系统返回实际月份的数据，不足部分补 0

#### Scenario: 趋势数据格式
- **WHEN** 返回趋势数据
- **THEN** 数据格式为 `{ labels: ['1月', '2月', ...], datasets: [{ label: '探店次数', data: [...] }, { label: '消费金额', data: [...] }] }`

---

### Requirement: 用户可以查看分类偏好

系统 SHALL 提供分类偏好接口，展示用户在各个分类的探店次数占比，用于绘制饼图。

#### Scenario: 查看分类偏好
- **WHEN** 用户查看分类偏好
- **THEN** 系统返回各分类的探店次数和占比

#### Scenario: 饼图数据格式
- **WHEN** 返回分类偏好数据
- **THEN** 数据格式为 `{ labels: ['火锅', '川菜', ...], data: [35, 25, ...] }`（百分比）

#### Scenario: 只有一个分类
- **WHEN** 用户只探店过一个分类
- **THEN** 系统返回该分类占比 100%

---

### Requirement: 用户可以查看消费分析

系统 SHALL 提供消费分析接口，展示用户在不同价格区间的探店次数分布，用于绘制柱状图。

#### Scenario: 查看消费分析
- **WHEN** 用户查看消费分析
- **THEN** 系统返回各价格区间（0-50、50-100、100-200、200-500、500+）的探店次数

#### Scenario: 柱状图数据格式
- **WHEN** 返回消费分析数据
- **THEN** 数据格式为 `{ labels: ['0-50', '50-100', ...], data: [25, 45, ...] }`

---

### Requirement: 用户可以查看评分分布

系统 SHALL 提供评分分布接口，展示用户给出的 1-5 星评分的次数分布，用于绘制柱状图。

#### Scenario: 查看评分分布
- **WHEN** 用户查看评分分布
- **THEN** 系统返回 1-5 星的评分次数

#### Scenario: 柱状图数据格式
- **WHEN** 返回评分分布数据
- **THEN** 数据格式为 `{ labels: ['1⭐', '2⭐', '3⭐', '4⭐', '5⭐'], data: [2, 8, 25, 48, 45] }`

---

### Requirement: 用户可以查看热门店铺 Top 10

系统 SHALL 提供热门店铺接口，展示用户去过最多的店铺 Top 10，包括店铺名称、去过次数、总消费金额。

#### Scenario: 查看热门店铺
- **WHEN** 用户查看热门店铺 Top 10
- **THEN** 系统返回去过次数最多的店铺列表，按次数倒序

#### Scenario: 探店店铺不足 10 家
- **WHEN** 用户探店的店铺总数 < 10
- **THEN** 系统返回实际数量的店铺列表

---

### Requirement: 用户可以查看地图热力图

系统 SHALL 提供地图热力图接口，展示用户探店的地理分布，返回经纬度坐标和权重数据。

#### Scenario: 查看地图热力图
- **WHEN** 用户查看地图热力图
- **THEN** 系统返回所有探店笔记的地理位置坐标和权重（去过次数）

#### Scenario: 热力图数据格式
- **WHEN** 返回热力图数据
- **THEN** 数据格式为 `{ points: [{ lat: 39.9042, lng: 116.4074, weight: 8 }, ...] }`

#### Scenario: 笔记无地理位置
- **WHEN** 笔记没有 location 字段
- **THEN** 系统使用店铺的 location 字段

---

### Requirement: 用户可以查看时间热力图

系统 SHALL 提供时间热力图接口，展示用户一周内不同时间段的探店分布（早餐、午餐、晚餐、夜宵）。

#### Scenario: 查看时间热力图
- **WHEN** 用户查看时间热力图
- **THEN** 系统返回一周 7 天 × 4 个时间段的探店次数矩阵

#### Scenario: 热力图数据格式
- **WHEN** 返回时间热力图数据
- **THEN** 数据格式为 `{ data: [{ day: '周一', time: '早餐', count: 0 }, { day: '周一', time: '午餐', count: 5 }, ...] }`

#### Scenario: 时间段划分
- **WHEN** 计算时间段
- **THEN** 系统按以下规则划分：早餐（6:00-10:00）、午餐（10:00-14:00）、晚餐（14:00-20:00）、夜宵（20:00-6:00）

---

### Requirement: 用户可以查看标签云

系统 SHALL 提供标签云接口，展示用户最常使用的标签及其使用频率。

#### Scenario: 查看标签云
- **WHEN** 用户查看标签云
- **THEN** 系统返回用户使用过的所有标签及其使用次数

#### Scenario: 标签云数据格式
- **WHEN** 返回标签云数据
- **THEN** 数据格式为 `{ tags: [{ text: '好吃', weight: 45 }, { text: '环境好', weight: 38 }, ...] }`

#### Scenario: 标签权重计算
- **WHEN** 计算标签权重
- **THEN** 权重 = 标签使用次数

---

### Requirement: 用户可以查看平台概览

系统 SHALL 提供平台概览接口，展示平台的总用户数、活跃用户数、总店铺数、总笔记数等全局统计数据。

#### Scenario: 查看平台概览
- **WHEN** 用户查看平台概览
- **THEN** 系统返回总用户数、活跃用户数（30 天）、总店铺数、总笔记数、总评论数、总点赞数、总收藏数

#### Scenario: 活跃用户定义
- **WHEN** 计算活跃用户数
- **THEN** 活跃用户 = 最近 30 天有探店记录的用户

---

### Requirement: 用户可以查看平台增长趋势

系统 SHALL 提供平台增长趋势接口，展示最近 12 个月的用户、笔记、店铺增长趋势，用于绘制折线图。

#### Scenario: 查看增长趋势
- **WHEN** 用户查看平台增长趋势
- **THEN** 系统返回最近 12 个月的月度数据（新增用户数、新增笔记数、新增店铺数）

#### Scenario: 趋势数据格式
- **WHEN** 返回增长趋势数据
- **THEN** 数据格式为 `{ labels: ['2025-06', '2025-07', ...], datasets: [{ label: '新增用户', data: [...] }, { label: '新增笔记', data: [...] }, { label: '新增店铺', data: [...] }] }`

---

### Requirement: 用户可以查看热门分类排行

系统 SHALL 提供热门分类排行接口，展示各分类的店铺数和笔记数排行。

#### Scenario: 查看热门分类
- **WHEN** 用户查看热门分类排行
- **THEN** 系统返回所有分类的店铺数和笔记数，按笔记数倒序

---

### Requirement: 用户可以查看热门店铺排行

系统 SHALL 提供热门店铺排行接口，展示平台上最受欢迎的店铺 Top 50，按热度排序。

#### Scenario: 查看热门店铺排行
- **WHEN** 用户查看热门店铺 Top 50
- **THEN** 系统返回按热度排序的店铺列表（热度 = 笔记数 + 收藏数 + 点赞数）

#### Scenario: 指定返回数量
- **WHEN** 用户指定返回 Top N（如 Top 10、Top 20）
- **THEN** 系统返回对应数量的店铺列表

---

### Requirement: 用户可以查看热门笔记排行

系统 SHALL 提供热门笔记排行接口，展示平台上最受欢迎的笔记 Top 50，按热度排序。

#### Scenario: 查看热门笔记排行
- **WHEN** 用户查看热门笔记 Top 50
- **THEN** 系统返回按热度排序的笔记列表（热度 = 点赞数 + 评论数 + 收藏数 + 浏览量）

---

### Requirement: 用户可以查看活跃用户排行

系统 SHALL 提供活跃用户排行接口，展示平台上最活跃的用户 Top 50，按影响力排序。

#### Scenario: 查看活跃用户排行
- **WHEN** 用户查看活跃用户 Top 50
- **THEN** 系统返回按影响力排序的用户列表（影响力 = 笔记数 + 粉丝数 + 获赞总数）

---

### Requirement: 用户可以查看店铺统计概览

系统 SHALL 提供店铺统计概览接口，展示单个店铺的总笔记数、总浏览量、总点赞数、平均评分等统计数据。

#### Scenario: 查看店铺概览
- **WHEN** 用户查看某店铺的统计概览
- **THEN** 系统返回该店铺的总笔记数、总浏览量、总点赞数、总收藏数、总评论数、平均评分、平均消费、独立探店用户数

---

### Requirement: 用户可以查看店铺趋势数据

系统 SHALL 提供店铺趋势数据接口，展示店铺最近 12 个月的笔记数、浏览量、点赞数变化趋势，用于绘制折线图。

#### Scenario: 查看店铺趋势
- **WHEN** 用户查看店铺趋势
- **THEN** 系统返回最近 12 个月的月度数据（笔记数、浏览量、点赞数、收藏数、平均评分）

---

### Requirement: 用户可以查看店铺评分趋势

系统 SHALL 提供店铺评分趋势接口，展示店铺最近 12 个月的平均评分变化，用于绘制折线图。

#### Scenario: 查看评分趋势
- **WHEN** 用户查看店铺评分趋势
- **THEN** 系统返回最近 12 个月的月度平均评分

---

### Requirement: 用户可以查看店铺评分分布

系统 SHALL 提供店铺评分分布接口，展示店铺收到的 1-5 星评分的次数和占比，用于绘制柱状图。

#### Scenario: 查看店铺评分分布
- **WHEN** 用户查看店铺评分分布
- **THEN** 系统返回 1-5 星的评分次数和占比

---

### Requirement: 用户可以查看店铺热门笔记

系统 SHALL 提供店铺热门笔记接口，展示该店铺最受欢迎的笔记 Top 10。

#### Scenario: 查看店铺热门笔记
- **WHEN** 用户查看店铺热门笔记 Top 10
- **THEN** 系统返回该店铺按热度排序的笔记列表

---

### Requirement: 用户可以查看店铺活跃用户

系统 SHALL 提供店铺活跃用户接口，展示来这家店最多的用户 Top 10。

#### Scenario: 查看店铺活跃用户
- **WHEN** 用户查看店铺活跃用户 Top 10
- **THEN** 系统返回来该店铺次数最多的用户列表，包括去过次数、总消费、平均评分

---

### Requirement: 统计数据缓存策略

系统 SHALL 将统计数据缓存到 Redis，缓存时间为 7 天，降级策略为读取 MongoDB。

#### Scenario: 缓存命中
- **WHEN** 用户查询统计数据，且 Redis 缓存存在
- **THEN** 系统从 Redis 返回数据，不查询 MongoDB

#### Scenario: 缓存未命中
- **WHEN** 用户查询统计数据，且 Redis 缓存不存在
- **THEN** 系统从 MongoDB 查询数据，并更新 Redis 缓存

#### Scenario: Redis 不可用
- **WHEN** Redis 服务不可用
- **THEN** 系统直接从 MongoDB 查询数据，不影响功能

---

### Requirement: 统计数据模型

系统 SHALL 使用以下数据模型存储统计数据：

**UserStats（个人统计）：**
- `userId`: ObjectId，用户 ID
- `date`: Date，统计日期
- `overview`: Object，概览数据
- `trend`: Object，趋势数据
- `categoryDistribution`: Array，分类偏好
- `priceDistribution`: Array，消费分析
- `ratingDistribution`: Array，评分分布
- `topShops`: Array，热门店铺
- `geoHeatmap`: Array，地图热力图
- `timeHeatmap`: Array，时间热力图
- `tagCloud`: Array，标签云

**PlatformStats（全局统计）：**
- `date`: Date，统计日期
- `overview`: Object，平台概览
- `growthTrend`: Object，增长趋势
- `topCategories`: Array，热门分类
- `topShops`: Array，热门店铺
- `topRecords`: Array，热门笔记
- `topUsers`: Array，活跃用户
- `cityDistribution`: Array，城市分布
- `priceDistribution`: Array，价格分布
- `topTags`: Array，热门标签

**ShopStats（店铺统计）：**
- `shopId`: ObjectId，店铺 ID
- `date`: Date，统计日期
- `overview`: Object，店铺概览
- `trend`: Object，趋势数据
- `ratingTrend`: Array，评分趋势
- `ratingDistribution`: Array，评分分布
- `topRecords`: Array，热门笔记
- `topVisitors`: Array，活跃用户
- `tagCloud`: Array，标签云
- `priceDistribution`: Array，消费分布
- `timeDistribution`: Array，时间分布
- `weekDistribution`: Array，周分布

#### Scenario: 统计数据索引
- **WHEN** 系统初始化时
- **THEN** 为 UserStats 创建 `{ userId: 1, date: -1 }` 唯一索引，为 ShopStats 创建 `{ shopId: 1, date: -1 }` 唯一索引，为 PlatformStats 创建 `{ date: -1 }` 唯一索引
