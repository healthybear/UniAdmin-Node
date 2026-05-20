## ADDED Requirements

### Requirement: 用户可以全局搜索内容

系统 SHALL 提供全局搜索接口，支持同时搜索店铺、探店笔记、用户，返回综合搜索结果。

#### Scenario: 全局搜索
- **WHEN** 用户输入关键词进行全局搜索
- **THEN** 系统返回匹配的店铺、笔记、用户列表，按相关度排序

#### Scenario: 搜索关键词为空
- **WHEN** 用户提交空关键词搜索
- **THEN** 系统返回错误提示"搜索关键词不能为空"

#### Scenario: 搜索关键词过短
- **WHEN** 用户提交少于 2 个字符的关键词
- **THEN** 系统返回错误提示"搜索关键词至少 2 个字符"

#### Scenario: 搜索无结果
- **WHEN** 用户搜索的关键词无匹配结果
- **THEN** 系统返回空列表，提示"未找到相关内容"

---

### Requirement: 用户可以搜索店铺

系统 SHALL 提供店铺搜索接口，支持按店铺名称、地址、描述进行全文搜索。

#### Scenario: 按店铺名称搜索
- **WHEN** 用户输入店铺名称关键词搜索
- **THEN** 系统返回名称匹配的店铺列表

#### Scenario: 按地址搜索
- **WHEN** 用户输入地址关键词搜索
- **THEN** 系统返回地址匹配的店铺列表

#### Scenario: 按分类筛选搜索结果
- **WHEN** 用户指定分类搜索店铺
- **THEN** 系统返回该分类下匹配的店铺列表

#### Scenario: 分页查询搜索结果
- **WHEN** 用户指定页码和每页数量查询搜索结果
- **THEN** 系统返回对应页的店铺数据和总数

---

### Requirement: 用户可以搜索探店笔记

系统 SHALL 提供笔记搜索接口，支持按笔记内容、店铺名称、菜品名称、标签进行全文搜索。

#### Scenario: 按笔记内容搜索
- **WHEN** 用户输入笔记内容关键词搜索
- **THEN** 系统返回内容匹配的笔记列表

#### Scenario: 按店铺名称搜索笔记
- **WHEN** 用户输入店铺名称搜索笔记
- **THEN** 系统返回该店铺相关的笔记列表

#### Scenario: 按标签搜索笔记
- **WHEN** 用户输入标签关键词搜索笔记
- **THEN** 系统返回包含该标签的笔记列表

#### Scenario: 按评分筛选搜索结果
- **WHEN** 用户指定最低评分（如 4 星以上）搜索笔记
- **THEN** 系统返回评分符合条件的笔记列表

#### Scenario: 分页查询搜索结果
- **WHEN** 用户指定页码和每页数量查询搜索结果
- **THEN** 系统返回对应页的笔记数据和总数

---

### Requirement: 用户可以搜索用户

系统 SHALL 提供用户搜索接口，支持按用户昵称进行全文搜索。

#### Scenario: 按昵称搜索用户
- **WHEN** 用户输入昵称关键词搜索
- **THEN** 系统返回昵称匹配的用户列表

#### Scenario: 搜索结果按粉丝数排序
- **WHEN** 用户搜索用户
- **THEN** 系统返回的用户列表按粉丝数倒序排列

#### Scenario: 分页查询搜索结果
- **WHEN** 用户指定页码和每页数量查询搜索结果
- **THEN** 系统返回对应页的用户数据和总数

---

### Requirement: 系统提供热门搜索词

系统 SHALL 记录用户的搜索关键词，统计热门搜索词，用于搜索页面的推荐展示。

#### Scenario: 查看热门搜索词
- **WHEN** 用户打开搜索页面
- **THEN** 系统返回最近 7 天的热门搜索词 Top 10

#### Scenario: 点击热门搜索词
- **WHEN** 用户点击热门搜索词
- **THEN** 系统使用该关键词执行搜索

#### Scenario: 热门搜索词更新
- **WHEN** 每天凌晨 3:00 定时任务执行
- **THEN** 系统重新统计最近 7 天的热门搜索词

---

### Requirement: 搜索使用 MongoDB Text Index

系统 SHALL 使用 MongoDB Text Index 实现全文搜索，支持中文分词。

#### Scenario: 店铺 Text Index
- **WHEN** 系统初始化时
- **THEN** 为 Shop 表的 name、address、description 字段创建 Text Index

#### Scenario: 笔记 Text Index
- **WHEN** 系统初始化时
- **THEN** 为 ExploreRecord 表的 content、restaurantName、foodName、tags 字段创建 Text Index

#### Scenario: 用户 Text Index
- **WHEN** 系统初始化时
- **THEN** 为 User 表的 nickname 字段创建 Text Index

---

### Requirement: 搜索结果限制

系统 SHALL 限制搜索结果的最大返回数量，防止性能问题。

#### Scenario: 全局搜索结果限制
- **WHEN** 用户进行全局搜索
- **THEN** 系统每种类型（店铺、笔记、用户）最多返回 20 条结果

#### Scenario: 单类型搜索结果限制
- **WHEN** 用户搜索单一类型（如只搜索店铺）
- **THEN** 系统最多返回 100 条结果

#### Scenario: 分页查询限制
- **WHEN** 用户分页查询搜索结果
- **THEN** 系统每页最多返回 20 条数据

---

### Requirement: 搜索历史记录

系统 SHALL 记录用户的搜索历史，用于个性化推荐和热门搜索词统计。

#### Scenario: 记录搜索历史
- **WHEN** 已登录用户执行搜索
- **THEN** 系统记录搜索关键词、搜索时间、用户 ID

#### Scenario: 查看搜索历史
- **WHEN** 用户打开搜索页面
- **THEN** 系统返回该用户最近 10 条搜索历史

#### Scenario: 清空搜索历史
- **WHEN** 用户点击清空搜索历史
- **THEN** 系统删除该用户的所有搜索历史记录

#### Scenario: 未登录用户搜索
- **WHEN** 未登录用户执行搜索
- **THEN** 系统不记录搜索历史

---

### Requirement: 搜索性能优化

系统 SHALL 对搜索结果进行缓存，提升搜索性能。

#### Scenario: 热门搜索词缓存
- **WHEN** 用户查询热门搜索词
- **THEN** 系统从 Redis 缓存返回数据（缓存 1 小时）

#### Scenario: 搜索结果缓存
- **WHEN** 用户搜索相同关键词
- **THEN** 系统从 Redis 缓存返回结果（缓存 5 分钟）

#### Scenario: 搜索历史不缓存
- **WHEN** 用户查看搜索历史
- **THEN** 系统实时查询数据库，不使用缓存
