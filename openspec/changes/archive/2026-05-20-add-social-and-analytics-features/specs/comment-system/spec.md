## ADDED Requirements

### Requirement: 用户可以对探店笔记发表评论

系统 SHALL 允许已登录用户对已发布的探店笔记发表评论。评论内容不能为空，长度不超过 500 字符。

#### Scenario: 成功发表评论
- **WHEN** 已登录用户对已发布的笔记提交评论内容
- **THEN** 系统创建评论记录，笔记的评论数 +1，返回评论详情

#### Scenario: 评论内容为空
- **WHEN** 用户提交空评论内容
- **THEN** 系统返回错误提示"评论内容不能为空"

#### Scenario: 评论内容超长
- **WHEN** 用户提交超过 500 字符的评论内容
- **THEN** 系统返回错误提示"评论内容不能超过 500 字符"

#### Scenario: 未登录用户发表评论
- **WHEN** 未登录用户尝试发表评论
- **THEN** 系统返回 401 未授权错误

#### Scenario: 对不存在的笔记发表评论
- **WHEN** 用户对不存在的笔记 ID 发表评论
- **THEN** 系统返回 404 错误"笔记不存在"

#### Scenario: 对已删除的笔记发表评论
- **WHEN** 用户对状态为 deleted 的笔记发表评论
- **THEN** 系统返回错误提示"该笔记已被删除"

---

### Requirement: 用户可以回复评论

系统 SHALL 允许已登录用户回复已发布的评论，形成二级评论结构。回复内容不能为空，长度不超过 500 字符。

#### Scenario: 成功回复评论
- **WHEN** 已登录用户对已发布的评论提交回复内容
- **THEN** 系统创建回复记录，关联到父评论，返回回复详情

#### Scenario: 回复不存在的评论
- **WHEN** 用户回复不存在的评论 ID
- **THEN** 系统返回 404 错误"评论不存在"

#### Scenario: 回复已删除的评论
- **WHEN** 用户回复状态为 deleted 的评论
- **THEN** 系统返回错误提示"该评论已被删除"

---

### Requirement: 用户可以查看笔记的评论列表

系统 SHALL 提供接口查询指定笔记的评论列表，支持分页，按时间倒序排列。评论列表包含一级评论和对应的回复。

#### Scenario: 查看笔记评论列表
- **WHEN** 用户请求查看笔记的评论列表
- **THEN** 系统返回该笔记的所有一级评论，每条评论包含最新的 3 条回复

#### Scenario: 查看评论的所有回复
- **WHEN** 用户请求查看某条评论的所有回复
- **THEN** 系统返回该评论的所有回复，按时间倒序排列

#### Scenario: 分页查询评论
- **WHEN** 用户指定页码和每页数量查询评论
- **THEN** 系统返回对应页的评论数据和总数

---

### Requirement: 用户可以删除自己的评论

系统 SHALL 允许用户删除自己发表的评论。删除评论时，评论状态标记为 deleted，不实际删除数据。

#### Scenario: 成功删除自己的评论
- **WHEN** 用户删除自己发表的评论
- **THEN** 系统将评论状态标记为 deleted，笔记的评论数 -1

#### Scenario: 删除他人的评论
- **WHEN** 用户尝试删除他人的评论
- **THEN** 系统返回 403 错误"无权删除他人的评论"

#### Scenario: 删除不存在的评论
- **WHEN** 用户删除不存在的评论 ID
- **THEN** 系统返回 404 错误"评论不存在"

#### Scenario: 删除已删除的评论
- **WHEN** 用户删除状态为 deleted 的评论
- **THEN** 系统返回错误提示"该评论已被删除"

---

### Requirement: 用户可以点赞评论

系统 SHALL 允许已登录用户对评论进行点赞和取消点赞。同一用户对同一评论只能点赞一次。

#### Scenario: 成功点赞评论
- **WHEN** 用户对未点赞的评论进行点赞
- **THEN** 系统创建点赞记录，评论的点赞数 +1

#### Scenario: 取消点赞评论
- **WHEN** 用户对已点赞的评论取消点赞
- **THEN** 系统删除点赞记录，评论的点赞数 -1

#### Scenario: 重复点赞评论
- **WHEN** 用户对已点赞的评论再次点赞
- **THEN** 系统返回错误提示"已经点赞过该评论"

#### Scenario: 点赞不存在的评论
- **WHEN** 用户点赞不存在的评论 ID
- **THEN** 系统返回 404 错误"评论不存在"

---

### Requirement: 评论数据模型

系统 SHALL 使用以下数据模型存储评论：

- `_id`: ObjectId，评论唯一标识
- `record`: ObjectId，关联的探店笔记 ID
- `user`: ObjectId，评论用户 ID
- `content`: String，评论内容（1-500 字符）
- `parentComment`: ObjectId（可选），父评论 ID（null 表示一级评论）
- `replyTo`: ObjectId（可选），回复的用户 ID（用于 @ 显示）
- `likeCount`: Number，点赞数（默认 0）
- `status`: Enum，状态（published/deleted）
- `createdAt`: Date，创建时间
- `updatedAt`: Date，更新时间

#### Scenario: 创建一级评论
- **WHEN** 用户发表评论时 parentComment 为空
- **THEN** 系统创建一级评论，parentComment 字段为 null

#### Scenario: 创建回复
- **WHEN** 用户回复评论时指定 parentComment
- **THEN** 系统创建回复，parentComment 字段指向父评论 ID

---

### Requirement: 评论索引优化

系统 SHALL 为评论表创建以下索引以优化查询性能：

- `{ record: 1, createdAt: -1 }`: 查询笔记的评论列表
- `{ parentComment: 1, createdAt: -1 }`: 查询评论的回复列表
- `{ user: 1, createdAt: -1 }`: 查询用户的评论历史
- `{ status: 1 }`: 按状态筛选评论

#### Scenario: 查询笔记评论列表性能
- **WHEN** 查询包含 1000+ 条评论的笔记
- **THEN** 系统使用 record 索引，查询响应时间 < 100ms

#### Scenario: 查询评论回复列表性能
- **WHEN** 查询包含 100+ 条回复的评论
- **THEN** 系统使用 parentComment 索引，查询响应时间 < 50ms
