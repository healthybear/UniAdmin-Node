## ADDED Requirements

### Requirement: 用户可以举报不当内容

系统 SHALL 允许已登录用户举报探店笔记、评论、用户等不当内容。举报时需要选择举报原因并提供详细说明。

#### Scenario: 举报探店笔记
- **WHEN** 用户举报某条探店笔记
- **THEN** 系统创建举报记录，targetType = record，status = pending

#### Scenario: 举报评论
- **WHEN** 用户举报某条评论
- **THEN** 系统创建举报记录，targetType = comment，status = pending

#### Scenario: 举报用户
- **WHEN** 用户举报某个用户
- **THEN** 系统创建举报记录，targetType = user，status = pending

#### Scenario: 举报原因为空
- **WHEN** 用户提交举报时未选择举报原因
- **THEN** 系统返回错误提示"请选择举报原因"

#### Scenario: 举报说明过长
- **WHEN** 用户提交超过 500 字符的举报说明
- **THEN** 系统返回错误提示"举报说明不能超过 500 字符"

#### Scenario: 未登录用户举报
- **WHEN** 未登录用户尝试举报内容
- **THEN** 系统返回 401 未授权错误

#### Scenario: 举报不存在的内容
- **WHEN** 用户举报不存在的笔记/评论/用户 ID
- **THEN** 系统返回 404 错误"举报对象不存在"

---

### Requirement: 举报原因分类

系统 SHALL 提供以下举报原因供用户选择：

- `spam`: 垃圾信息
- `inappropriate`: 不当内容（色情、暴力等）
- `fake`: 虚假信息
- `other`: 其他原因

#### Scenario: 选择垃圾信息
- **WHEN** 用户选择"垃圾信息"作为举报原因
- **THEN** 系统记录 reason = spam

#### Scenario: 选择不当内容
- **WHEN** 用户选择"不当内容"作为举报原因
- **THEN** 系统记录 reason = inappropriate

#### Scenario: 选择虚假信息
- **WHEN** 用户选择"虚假信息"作为举报原因
- **THEN** 系统记录 reason = fake

#### Scenario: 选择其他原因
- **WHEN** 用户选择"其他原因"作为举报原因
- **THEN** 系统记录 reason = other，要求用户填写详细说明

---

### Requirement: 管理员可以查看举报列表

系统 SHALL 提供管理员接口查看所有举报记录，支持按状态、类型筛选，支持分页。

#### Scenario: 查看所有举报
- **WHEN** 管理员查看举报列表
- **THEN** 系统返回所有举报记录，按创建时间倒序

#### Scenario: 筛选待处理举报
- **WHEN** 管理员筛选 status = pending 的举报
- **THEN** 系统只返回待处理的举报记录

#### Scenario: 筛选已处理举报
- **WHEN** 管理员筛选 status = resolved 的举报
- **THEN** 系统只返回已处理的举报记录

#### Scenario: 按举报类型筛选
- **WHEN** 管理员筛选 targetType = record 的举报
- **THEN** 系统只返回举报笔记的记录

#### Scenario: 分页查询举报列表
- **WHEN** 管理员指定页码和每页数量查询举报列表
- **THEN** 系统返回对应页的举报数据和总数

#### Scenario: 非管理员查看举报列表
- **WHEN** 普通用户尝试查看举报列表
- **THEN** 系统返回 403 错误"无权访问"

---

### Requirement: 管理员可以处理举报

系统 SHALL 允许管理员审核举报，标记为处理中、已处理或已驳回，并填写处理结果。

#### Scenario: 标记举报为处理中
- **WHEN** 管理员开始处理某条举报
- **THEN** 系统将举报状态更新为 processing，记录处理人

#### Scenario: 通过举报并删除内容
- **WHEN** 管理员通过举报，确认内容违规
- **THEN** 系统将举报状态更新为 resolved，删除被举报的内容（标记为 deleted）

#### Scenario: 通过举报并封禁用户
- **WHEN** 管理员通过举报，确认用户违规
- **THEN** 系统将举报状态更新为 resolved，封禁被举报的用户（标记为 banned）

#### Scenario: 驳回举报
- **WHEN** 管理员驳回举报，认为内容无违规
- **THEN** 系统将举报状态更新为 rejected，保留被举报的内容

#### Scenario: 填写处理结果
- **WHEN** 管理员处理举报时填写处理结果说明
- **THEN** 系统记录处理结果到 handleResult 字段

#### Scenario: 非管理员处理举报
- **WHEN** 普通用户尝试处理举报
- **THEN** 系统返回 403 错误"无权操作"

#### Scenario: 处理不存在的举报
- **WHEN** 管理员处理不存在的举报 ID
- **THEN** 系统返回 404 错误"举报不存在"

---

### Requirement: 用户可以查看自己的举报记录

系统 SHALL 允许用户查看自己提交的举报记录和处理状态。

#### Scenario: 查看我的举报记录
- **WHEN** 用户查看自己的举报记录
- **THEN** 系统返回该用户提交的所有举报，按创建时间倒序

#### Scenario: 查看举报处理状态
- **WHEN** 用户查看某条举报的详情
- **THEN** 系统返回举报的当前状态和处理结果（如果已处理）

#### Scenario: 分页查询举报记录
- **WHEN** 用户指定页码和每页数量查询举报记录
- **THEN** 系统返回对应页的举报数据和总数

---

### Requirement: 举报数据模型

系统 SHALL 使用以下数据模型存储举报记录：

- `_id`: ObjectId，举报记录唯一标识
- `reporter`: ObjectId，举报人用户 ID
- `targetType`: Enum，举报对象类型（record, comment, user）
- `targetId`: ObjectId，被举报对象 ID
- `reason`: Enum，举报原因（spam, inappropriate, fake, other）
- `description`: String，详细说明（最多 500 字符）
- `status`: Enum，处理状态（pending, processing, resolved, rejected）
- `handler`: ObjectId（可选），处理人管理员 ID
- `handleResult`: String（可选），处理结果说明
- `createdAt`: Date，创建时间
- `updatedAt`: Date，更新时间

#### Scenario: 创建举报记录
- **WHEN** 用户提交举报
- **THEN** 系统创建举报记录，status = pending，handler 和 handleResult 为空

#### Scenario: 管理员处理举报
- **WHEN** 管理员处理举报
- **THEN** 系统更新 status、handler、handleResult 字段

---

### Requirement: 举报索引优化

系统 SHALL 为举报表创建以下索引以优化查询性能：

- `{ status: 1, createdAt: -1 }`: 查询待处理举报列表
- `{ reporter: 1, createdAt: -1 }`: 查询用户的举报记录
- `{ targetType: 1, targetId: 1 }`: 查询某个对象的举报记录
- `{ handler: 1, createdAt: -1 }`: 查询管理员处理的举报记录

#### Scenario: 查询待处理举报性能
- **WHEN** 查询包含 1000+ 条举报记录的待处理列表
- **THEN** 系统使用 status 索引，查询响应时间 < 100ms

#### Scenario: 查询用户举报记录性能
- **WHEN** 查询某用户提交的所有举报记录
- **THEN** 系统使用 reporter 索引，查询响应时间 < 50ms

---

### Requirement: 举报频率限制

系统 SHALL 限制用户的举报频率，防止恶意举报。

#### Scenario: 正常举报频率
- **WHEN** 用户每天举报次数 < 10 次
- **THEN** 系统允许提交举报

#### Scenario: 举报频率过高
- **WHEN** 用户每天举报次数 >= 10 次
- **THEN** 系统返回错误提示"今日举报次数已达上限"

#### Scenario: 重复举报同一对象
- **WHEN** 用户对同一对象重复提交举报
- **THEN** 系统返回错误提示"已举报过该内容，请勿重复举报"

---

### Requirement: 举报统计

系统 SHALL 统计举报数据，用于内容安全监控。

#### Scenario: 统计待处理举报数量
- **WHEN** 管理员查看举报概览
- **THEN** 系统返回 status = pending 的举报总数

#### Scenario: 统计举报类型分布
- **WHEN** 管理员查看举报统计
- **THEN** 系统返回各举报原因的数量分布

#### Scenario: 统计被举报最多的内容
- **WHEN** 管理员查看举报热点
- **THEN** 系统返回被举报次数最多的笔记/评论/用户 Top 10

#### Scenario: 统计管理员处理效率
- **WHEN** 管理员查看处理统计
- **THEN** 系统返回每个管理员处理的举报数量和平均处理时长
