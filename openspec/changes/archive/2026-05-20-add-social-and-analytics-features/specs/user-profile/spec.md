## MODIFIED Requirements

### Requirement: 用户模型扩展统计字段

系统 SHALL 在 User 模型中新增粉丝数、关注数、笔记数等统计字段，用于社交功能和统计分析。

**原有字段保持不变，新增以下字段：**

- `followerCount`: Number，粉丝数（默认 0）
- `followingCount`: Number，关注数（默认 0）
- `recordCount`: Number，笔记数（默认 0）

#### Scenario: 用户关注时更新计数
- **WHEN** 用户 A 关注用户 B
- **THEN** 系统将用户 A 的 followingCount +1，用户 B 的 followerCount +1

#### Scenario: 用户取消关注时更新计数
- **WHEN** 用户 A 取消关注用户 B
- **THEN** 系统将用户 A 的 followingCount -1，用户 B 的 followerCount -1

#### Scenario: 用户发布笔记时更新计数
- **WHEN** 用户发布新的探店笔记
- **THEN** 系统将用户的 recordCount +1

#### Scenario: 用户删除笔记时更新计数
- **WHEN** 用户删除探店笔记
- **THEN** 系统将用户的 recordCount -1

#### Scenario: 查询用户信息时返回统计数据
- **WHEN** 查询用户信息
- **THEN** 系统返回的用户信息包含 followerCount、followingCount、recordCount 字段

---

### Requirement: 用户模型数据结构更新

系统 SHALL 更新 User Schema，添加统计字段的定义和索引。

**更新后的 Schema 片段：**

```typescript
{
  // ... 原有字段 ...
  
  // 统计字段（新增）
  followerCount: {
    type: Number,
    default: 0,
    min: 0
  },
  followingCount: {
    type: Number,
    default: 0,
    min: 0
  },
  recordCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // ... 其他字段 ...
}

// 新增索引
userSchema.index({ followerCount: -1 }); // 按粉丝数排序
userSchema.index({ recordCount: -1 });   // 按笔记数排序
```

#### Scenario: 统计字段默认值
- **WHEN** 创建新用户
- **THEN** 系统将 followerCount、followingCount、recordCount 初始化为 0

#### Scenario: 统计字段非负约束
- **WHEN** 更新统计字段
- **THEN** 系统确保字段值 >= 0，不允许负数

---

### Requirement: 用户模型 toSafeJSON 方法更新

系统 SHALL 更新 toSafeJSON 方法，在返回的安全 JSON 对象中包含新增的统计字段。

**更新后的 toSafeJSON 方法返回值：**

```typescript
{
  id: obj._id,
  phone: obj.phone,
  nickname: obj.nickname,
  avatar: obj.avatar,
  globalRole: obj.globalRole,
  projectRoles: Object.fromEntries(obj.projectRoles),
  status: obj.status,
  followerCount: obj.followerCount,    // 新增
  followingCount: obj.followingCount,  // 新增
  recordCount: obj.recordCount,        // 新增
  lastLoginAt: obj.lastLoginAt,
  createdAt: obj.createdAt,
  updatedAt: obj.updatedAt
}
```

#### Scenario: 安全 JSON 包含统计字段
- **WHEN** 调用 user.toSafeJSON()
- **THEN** 返回的对象包含 followerCount、followingCount、recordCount 字段

---

### Requirement: 数据迁移

系统 SHALL 为现有用户添加统计字段的默认值。

#### Scenario: 迁移现有用户数据
- **WHEN** 系统部署新版本
- **THEN** 为所有现有用户添加 followerCount = 0、followingCount = 0、recordCount = 0

#### Scenario: 初始化现有用户的笔记数
- **WHEN** 数据迁移时
- **THEN** 系统统计每个用户的现有笔记数量，更新 recordCount 字段

#### Scenario: 初始化现有用户的关注数据
- **WHEN** 数据迁移时
- **THEN** 如果已有 Follow 表数据，系统统计每个用户的粉丝数和关注数，更新对应字段
