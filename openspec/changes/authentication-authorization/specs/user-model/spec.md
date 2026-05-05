# 共享用户模型规范

## 概述
实现共享的用户模型，支持多种登录方式（手机号、微信小程序）和权限管理（全局角色 + 项目角色）。

## 能力定义

### 核心功能
- 支持手机号登录
- 支持微信小程序登录（openId、unionId）
- 全局角色管理（user、admin、super_admin）
- 项目级角色管理（projectRoles 对象）
- 设备信息记录
- 账号状态管理
- 时间戳记录

## 技术规范

### 数据模型设计

#### User Schema
```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  // 基本信息
  phone?: string;                    // 手机号（唯一）
  nickname?: string;                 // 昵称
  avatar?: string;                   // 头像URL
  
  // 微信信息
  wechatOpenId?: string;             // 微信小程序 openId（唯一）
  wechatUnionId?: string;            // 微信 unionId（可选，用于多小程序统一）
  
  // 权限信息
  globalRole: 'user' | 'admin' | 'super_admin';  // 全局角色
  projectRoles: {                    // 项目角色映射
    [projectId: string]: string;     // projectId -> role
  };
  
  // 账号状态
  status: 'active' | 'inactive' | 'banned';  // 账号状态
  
  // 时间戳
  lastLoginAt?: Date;                // 最后登录时间
  createdAt: Date;                   // 创建时间
  updatedAt: Date;                   // 更新时间
}

const userSchema = new Schema<IUser>(
  {
    phone: {
      type: String,
      sparse: true,                  // 稀疏索引，允许多个 null
      unique: true,
      trim: true,
      validate: {
        validator: (v: string) => /^1[3-9]\d{9}$/.test(v),
        message: '手机号格式不正确'
      }
    },
    nickname: {
      type: String,
      trim: true,
      maxlength: 50
    },
    avatar: {
      type: String,
      trim: true
    },
    wechatOpenId: {
      type: String,
      sparse: true,
      unique: true,
      trim: true
    },
    wechatUnionId: {
      type: String,
      sparse: true,
      index: true,
      trim: true
    },
    globalRole: {
      type: String,
      enum: ['user', 'admin', 'super_admin'],
      default: 'user',
      required: true
    },
    projectRoles: {
      type: Map,
      of: String,
      default: {}
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'banned'],
      default: 'active',
      required: true
    },
    lastLoginAt: {
      type: Date
    }
  },
  {
    timestamps: true,
    collection: 'users'
  }
);

// 索引
userSchema.index({ phone: 1 }, { sparse: true, unique: true });
userSchema.index({ wechatOpenId: 1 }, { sparse: true, unique: true });
userSchema.index({ wechatUnionId: 1 }, { sparse: true });
userSchema.index({ status: 1 });
userSchema.index({ createdAt: -1 });

// 实例方法
userSchema.methods = {
  /**
   * 检查用户是否有指定的全局角色
   */
  hasGlobalRole(role: string): boolean {
    const roleHierarchy = {
      user: 0,
      admin: 1,
      super_admin: 2
    };
    return roleHierarchy[this.globalRole] >= roleHierarchy[role];
  },

  /**
   * 检查用户在指定项目中是否有指定角色
   */
  hasProjectRole(projectId: string, role: string): boolean {
    return this.projectRoles.get(projectId) === role;
  },

  /**
   * 为用户分配项目角色
   */
  assignProjectRole(projectId: string, role: string): void {
    this.projectRoles.set(projectId, role);
  },

  /**
   * 移除用户的项目角色
   */
  removeProjectRole(projectId: string): void {
    this.projectRoles.delete(projectId);
  },

  /**
   * 更新最后登录时间
   */
  updateLastLogin(): void {
    this.lastLoginAt = new Date();
  },

  /**
   * 转换为安全的 JSON 对象（移除敏感信息）
   */
  toSafeJSON(): object {
    const obj = this.toObject();
    return {
      id: obj._id,
      phone: obj.phone,
      nickname: obj.nickname,
      avatar: obj.avatar,
      globalRole: obj.globalRole,
      projectRoles: Object.fromEntries(obj.projectRoles),
      status: obj.status,
      lastLoginAt: obj.lastLoginAt,
      createdAt: obj.createdAt,
      updatedAt: obj.updatedAt
    };
  }
};

// 静态方法
userSchema.statics = {
  /**
   * 通过手机号查找用户
   */
  async findByPhone(phone: string): Promise<IUser | null> {
    return this.findOne({ phone, status: { $ne: 'banned' } });
  },

  /**
   * 通过微信 openId 查找用户
   */
  async findByWechatOpenId(openId: string): Promise<IUser | null> {
    return this.findOne({ wechatOpenId: openId, status: { $ne: 'banned' } });
  },

  /**
   * 通过微信 unionId 查找用户
   */
  async findByWechatUnionId(unionId: string): Promise<IUser | null> {
    return this.findOne({ wechatUnionId: unionId, status: { $ne: 'banned' } });
  },

  /**
   * 创建或更新微信用户
   */
  async createOrUpdateWechatUser(data: {
    openId: string;
    unionId?: string;
    nickname?: string;
    avatar?: string;
  }): Promise<IUser> {
    let user = await this.findByWechatOpenId(data.openId);
    
    if (user) {
      // 更新用户信息
      if (data.nickname) user.nickname = data.nickname;
      if (data.avatar) user.avatar = data.avatar;
      if (data.unionId) user.wechatUnionId = data.unionId;
      user.updateLastLogin();
      await user.save();
    } else {
      // 创建新用户
      user = await this.create({
        wechatOpenId: data.openId,
        wechatUnionId: data.unionId,
        nickname: data.nickname,
        avatar: data.avatar,
        globalRole: 'user',
        status: 'active',
        lastLoginAt: new Date()
      });
    }
    
    return user;
  }
};

export const User = mongoose.model<IUser>('User', userSchema);
```

### TypeScript 类型定义

```typescript
// src/shared/types/user.ts
import { z } from 'zod';

// 全局角色枚举
export enum GlobalRole {
  USER = 'user',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin'
}

// 账号状态枚举
export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  BANNED = 'banned'
}

// 用户基本信息类型
export interface UserBasicInfo {
  id: string;
  phone?: string;
  nickname?: string;
  avatar?: string;
  globalRole: GlobalRole;
  status: UserStatus;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// 用户完整信息类型（包含项目角色）
export interface UserFullInfo extends UserBasicInfo {
  projectRoles: Record<string, string>;
}

// 创建用户 DTO
export const createUserSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确').optional(),
  nickname: z.string().max(50).optional(),
  avatar: z.string().url().optional(),
  wechatOpenId: z.string().optional(),
  wechatUnionId: z.string().optional(),
  globalRole: z.nativeEnum(GlobalRole).default(GlobalRole.USER)
});

export type CreateUserDTO = z.infer<typeof createUserSchema>;

// 更新用户 DTO
export const updateUserSchema = z.object({
  nickname: z.string().max(50).optional(),
  avatar: z.string().url().optional(),
  status: z.nativeEnum(UserStatus).optional()
});

export type UpdateUserDTO = z.infer<typeof updateUserSchema>;

// 分配项目角色 DTO
export const assignProjectRoleSchema = z.object({
  projectId: z.string().min(1),
  role: z.string().min(1)
});

export type AssignProjectRoleDTO = z.infer<typeof assignProjectRoleSchema>;
```

### 使用示例

#### 1. 创建用户
```typescript
import { User } from '@/shared/models/User';

// 手机号注册
const user = await User.create({
  phone: '13800138000',
  nickname: '张三',
  globalRole: 'user',
  status: 'active'
});

// 微信小程序登录创建用户
const wechatUser = await User.createOrUpdateWechatUser({
  openId: 'oxxxxxxxxxxxxxx',
  unionId: 'uxxxxxxxxxxxxxx',
  nickname: '微信用户',
  avatar: 'https://example.com/avatar.jpg'
});
```

#### 2. 查询用户
```typescript
// 通过手机号查找
const user = await User.findByPhone('13800138000');

// 通过微信 openId 查找
const wechatUser = await User.findByWechatOpenId('oxxxxxxxxxxxxxx');

// 通过 ID 查找
const userById = await User.findById(userId);
```

#### 3. 权限检查
```typescript
// 检查全局角色
if (user.hasGlobalRole('admin')) {
  // 用户是管理员或超级管理员
}

// 检查项目角色
if (user.hasProjectRole('project-demo', 'editor')) {
  // 用户在 demo 项目中是编辑者
}
```

#### 4. 角色管理
```typescript
// 分配项目角色
user.assignProjectRole('project-demo', 'editor');
await user.save();

// 移除项目角色
user.removeProjectRole('project-demo');
await user.save();
```

#### 5. 更新登录时间
```typescript
user.updateLastLogin();
await user.save();
```

#### 6. 安全输出
```typescript
// 返回给前端的安全数据（不包含敏感信息）
const safeUserData = user.toSafeJSON();
```

### 数据库索引策略

1. **唯一索引**
   - `phone`（稀疏索引，允许多个 null）
   - `wechatOpenId`（稀疏索引）

2. **普通索引**
   - `wechatUnionId`（用于跨小程序查询）
   - `status`（用于过滤被封禁用户）
   - `createdAt`（用于按时间排序）

### 数据迁移注意事项

1. **从旧系统迁移**
   - 如果旧系统有密码字段，需要单独处理
   - 确保手机号和 openId 的唯一性
   - 迁移时设置默认的 globalRole 和 status

2. **添加新字段**
   - 使用 MongoDB 的 `$set` 操作添加默认值
   - 确保索引正确创建

### 安全考虑

1. **敏感信息保护**
   - 使用 `toSafeJSON()` 方法过滤敏感字段
   - 不在日志中记录完整的手机号和 openId

2. **数据验证**
   - 手机号格式验证
   - 昵称长度限制
   - URL 格式验证

3. **账号状态**
   - 被封禁用户无法登录
   - 查询时自动过滤被封禁用户

## 文件清单

```
src/
├─ shared/
│   ├─ models/
│   │   ├─ User.ts           # 用户模型定义
│   │   └─ index.ts          # 导出文件
│   └─ types/
│       └─ user.ts           # 用户相关类型定义
```

## 验收标准

- [ ] User 模型定义完整
- [ ] 支持手机号和微信登录方式
- [ ] 实现全局角色和项目角色管理
- [ ] 实现所有实例方法和静态方法
- [ ] 创建必要的数据库索引
- [ ] 实现数据验证
- [ ] 实现安全的 JSON 输出
- [ ] 添加完整的 TypeScript 类型定义
- [ ] 通过所有测试用例
