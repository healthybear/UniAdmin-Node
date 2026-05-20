## ADDED Requirements

### Requirement: 系统自动创建互动通知

系统 SHALL 在用户互动行为发生时自动创建通知，通知接收者相关的互动事件。

#### Scenario: 点赞笔记通知
- **WHEN** 用户 A 点赞用户 B 的笔记
- **THEN** 系统创建通知给用户 B，类型为 like_record

#### Scenario: 评论笔记通知
- **WHEN** 用户 A 评论用户 B 的笔记
- **THEN** 系统创建通知给用户 B，类型为 comment_record

#### Scenario: 回复评论通知
- **WHEN** 用户 A 回复用户 B 的评论
- **THEN** 系统创建通知给用户 B，类型为 reply_comment

#### Scenario: 关注用户通知
- **WHEN** 用户 A 关注用户 B
- **THEN** 系统创建通知给用户 B，类型为 follow

#### Scenario: 自己点赞自己的笔记
- **WHEN** 用户 A 点赞自己的笔记
- **THEN** 系统不创建通知

#### Scenario: 自己评论自己的笔记
- **WHEN** 用户 A 评论自己的笔记
- **THEN** 系统不创建通知

---

### Requirement: 用户可以查看通知列表

系统 SHALL 提供通知列表接口，展示用户收到的所有通知，按时间倒序排列，支持分页。

#### Scenario: 查看通知列表
- **WHEN** 用户查看通知列表
- **THEN** 系统返回该用户的所有通知，按创建时间倒序

#### Scenario: 区分已读未读
- **WHEN** 用户查看通知列表
- **THEN** 系统返回的通知包含已读状态标识

#### Scenario: 筛选未读通知
- **WHEN** 用户筛选未读通知
- **THEN** 系统只返回 isRead = false 的通知

#### Scenario: 分页查询通知
- **WHEN** 用户指定页码和每页数量查询通知
- **THEN** 系统返回对应页的通知数据和总数

#### Scenario: 未登录用户查看通知
- **WHEN** 未登录用户尝试查看通知列表
- **THEN** 系统返回 401 未授权错误

---

### Requirement: 用户可以查看未读通知数量

系统 SHALL 提供未读通知数量接口，用于在界面上显示红点提示。

#### Scenario: 查看未读通知数量
- **WHEN** 用户查询未读通知数量
- **THEN** 系统返回 isRead = false 的通知总数

#### Scenario: 无未读通知
- **WHEN** 用户所有通知都已读
- **THEN** 系统返回未读数量为 0

#### Scenario: 未登录用户查询未读数量
- **WHEN** 未登录用户尝试查询未读数量
- **THEN** 系统返回 401 未授权错误

---

### Requirement: 用户可以标记通知为已读

系统 SHALL 允许用户将单条或全部通知标记为已读。

#### Scenario: 标记单条通知为已读
- **WHEN** 用户点击某条通知
- **THEN** 系统将该通知的 isRead 标记为 true

#### Scenario: 标记全部通知为已读
- **WHEN** 用户点击"全部已读"按钮
- **THEN** 系统将该用户的所有未读通知标记为已读

#### Scenario: 标记他人的通知
- **WHEN** 用户尝试标记他人的通知为已读
- **THEN** 系统返回 403 错误"无权操作他人的通知"

#### Scenario: 标记不存在的通知
- **WHEN** 用户标记不存在的通知 ID
- **THEN** 系统返回 404 错误"通知不存在"

---

### Requirement: 用户可以删除通知

系统 SHALL 允许用户删除自己的通知记录。

#### Scenario: 删除单条通知
- **WHEN** 用户删除某条通知
- **THEN** 系统删除该通知记录

#### Scenario: 删除他人的通知
- **WHEN** 用户尝试删除他人的通知
- **THEN** 系统返回 403 错误"无权删除他人的通知"

#### Scenario: 删除不存在的通知
- **WHEN** 用户删除不存在的通知 ID
- **THEN** 系统返回 404 错误"通知不存在"

---

### Requirement: 通知数据模型

系统 SHALL 使用以下数据模型存储通知：

- `_id`: ObjectId，通知唯一标识
- `recipient`: ObjectId，接收者用户 ID
- `sender`: ObjectId，发送者用户 ID
- `type`: Enum，通知类型（like_record, comment_record, reply_comment, follow, system）
- `relatedRecord`: ObjectId（可选），相关笔记 ID
- `relatedComment`: ObjectId（可选），相关评论 ID
- `content`: String，通知内容
- `isRead`: Boolean，是否已读（默认 false）
- `createdAt`: Date，创建时间

#### Scenario: 点赞笔记通知数据
- **WHEN** 创建点赞笔记通知
- **THEN** 系统设置 type = like_record，relatedRecord = 笔记 ID

#### Scenario: 评论笔记通知数据
- **WHEN** 创建评论笔记通知
- **THEN** 系统设置 type = comment_record，relatedRecord = 笔记 ID，relatedComment = 评论 ID

#### Scenario: 回复评论通知数据
- **WHEN** 创建回复评论通知
- **THEN** 系统设置 type = reply_comment，relatedComment = 评论 ID

#### Scenario: 关注用户通知数据
- **WHEN** 创建关注用户通知
- **THEN** 系统设置 type = follow，不设置 relatedRecord 和 relatedComment

---

### Requirement: 通知索引优化

系统 SHALL 为通知表创建以下索引以优化查询性能：

- `{ recipient: 1, isRead: 1, createdAt: -1 }`: 查询用户的未读通知列表
- `{ recipient: 1, createdAt: -1 }`: 查询用户的所有通知列表
- `{ createdAt: 1 }`: TTL 索引，自动删除 30 天前的通知

#### Scenario: 查询未读通知性能
- **WHEN** 查询拥有 1000+ 条通知的用户的未读通知
- **THEN** 系统使用复合索引，查询响应时间 < 50ms

#### Scenario: 自动清理过期通知
- **WHEN** 通知创建时间超过 30 天
- **THEN** MongoDB TTL 索引自动删除该通知

---

### Requirement: 通知去重机制

系统 SHALL 对相同类型的通知进行去重，避免通知泛滥。

#### Scenario: 同一用户多次点赞同一笔记
- **WHEN** 用户 A 多次点赞用户 B 的同一笔记
- **THEN** 系统只保留最新的一条点赞通知，删除旧的通知

#### Scenario: 同一用户多次关注同一用户
- **WHEN** 用户 A 多次关注用户 B（取消后再关注）
- **THEN** 系统只保留最新的一条关注通知，删除旧的通知

#### Scenario: 不同用户点赞同一笔记
- **WHEN** 用户 A 和用户 C 分别点赞用户 B 的同一笔记
- **THEN** 系统为用户 B 创建两条独立的点赞通知

---

### Requirement: 通知内容生成

系统 SHALL 根据通知类型自动生成通知内容文本。

#### Scenario: 点赞笔记通知内容
- **WHEN** 创建点赞笔记通知
- **THEN** 系统生成内容"{用户昵称} 赞了你的笔记"

#### Scenario: 评论笔记通知内容
- **WHEN** 创建评论笔记通知
- **THEN** 系统生成内容"{用户昵称} 评论了你的笔记：{评论内容前 20 字}"

#### Scenario: 回复评论通知内容
- **WHEN** 创建回复评论通知
- **THEN** 系统生成内容"{用户昵称} 回复了你：{回复内容前 20 字}"

#### Scenario: 关注用户通知内容
- **WHEN** 创建关注用户通知
- **THEN** 系统生成内容"{用户昵称} 关注了你"

---

### Requirement: 通知轮询机制

系统 SHALL 支持客户端轮询获取通知，不实现实时推送。

#### Scenario: 客户端轮询通知
- **WHEN** 小程序每 30 秒轮询一次通知接口
- **THEN** 系统返回最新的未读通知数量和通知列表

#### Scenario: 有新通知时
- **WHEN** 轮询时发现有新的未读通知
- **THEN** 小程序显示红点提示，更新通知列表

#### Scenario: 无新通知时
- **WHEN** 轮询时未读通知数量为 0
- **THEN** 小程序隐藏红点提示
