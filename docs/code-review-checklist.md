# 代码审查检查清单

本文档提供代码审查时的检查清单，确保所有代码符合项目规范。

## 📋 使用说明

- ✅ 表示符合规范
- ❌ 表示不符合规范，需要修改
- ⚠️ 表示需要注意或改进
- N/A 表示不适用

---

## 1. TypeScript 规范

### 1.1 类型安全

- [ ] 所有函数参数都有明确的类型声明
- [ ] 所有函数返回值都有明确的类型声明（或可推断）
- [ ] 没有使用 `any` 类型（除非有充分理由并添加注释说明）
- [ ] 接口和类型定义放在独立的 `types` 文件中
- [ ] 使用 `interface` 定义对象结构，使用 `type` 定义联合类型或复杂类型

### 1.2 严格模式

- [ ] tsconfig.json 中 `strict: true` 已启用
- [ ] 没有 `@ts-ignore` 或 `@ts-expect-error`（除非有充分理由并添加注释）
- [ ] 没有未使用的变量和参数（或使用 `_` 前缀标记）

**检查命令：**
```bash
npx tsc --noEmit
```

---

## 2. 代码注释规范

### 2.1 文件头注释（必需）

每个文件开头必须有文件头注释：

```typescript
/**
 * 文件名称/模块名称
 *
 * 文件用途和主要功能的简要说明
 * 可以多行描述
 */
```

**检查方法：**
```bash
# 查找缺少文件头注释的文件
find src -name "*.ts" -type f -exec sh -c 'head -5 "$1" | grep -q "^/\*\*" || echo "$1"' _ {} \;
```

### 2.2 类/接口注释（必需）

```typescript
/**
 * 类或接口的职责说明
 * 
 * 使用场景和注意事项
 */
export class ServiceName {
  // ...
}
```

### 2.3 方法/函数注释（必需）

```typescript
/**
 * 方法功能说明
 *
 * @param paramName - 参数说明
 * @returns 返回值说明
 * @throws {ErrorType} 可能抛出的异常
 */
async function methodName(paramName: string): Promise<Result> {
  // ...
}
```

### 2.4 复杂逻辑注释（推荐）

对于非显而易见的业务逻辑或算法，添加行内注释说明：

```typescript
// 使用 Redis 缓存验证码，有效期 5 分钟
await redis.setex(`sms:${phone}`, 300, code);
```

### 2.5 配置注释（必需）

配置文件中每个配置项都要说明用途：

```typescript
export default {
  // JWT 配置
  jwt: {
    secret: '',              // JWT 密钥，至少 32 字符
    accessTokenExpiry: '15m', // Access Token 有效期（15 分钟）
  }
};
```

---

## 3. 错误处理规范

### 3.1 统一错误封装

- [ ] 所有业务错误使用 `BusinessError` 封装
- [ ] 错误码使用 `ERROR_CODES` 常量
- [ ] 错误信息清晰、具体、对用户友好

```typescript
// ✅ 正确
throw new BusinessError({
  code: ERROR_CODES.AUTH_TOKEN_INVALID,
  message: '认证令牌已过期，请重新登录'
});

// ❌ 错误
throw new Error('token invalid');
```

### 3.2 错误传递

- [ ] 异步函数中的错误正确传递（使用 asyncHandler 或 try-catch）
- [ ] 不吞噬错误（除非有充分理由并记录日志）

---

## 4. API 响应格式规范

### 4.1 成功响应

- [ ] 使用 `successResponse` 函数
- [ ] 响应格式统一：`{ code, message, data, timestamp }`

```typescript
// ✅ 正确
successResponse(res, data, '操作成功');

// ❌ 错误
res.json({ success: true, result: data });
```

### 4.2 错误响应

- [ ] 使用 `errorResponse` 函数或通过错误处理中间件自动处理
- [ ] 错误响应格式统一：`{ code, message, details?, timestamp }`

---

## 5. 异步处理规范

### 5.1 asyncHandler 包装

- [ ] 所有异步路由处理器使用 `asyncHandler` 包装
- [ ] 即使是简单的同步路由，为了一致性也建议使用 asyncHandler

```typescript
// ✅ 正确
router.get('/users', asyncHandler(async (req, res) => {
  const users = await userService.getUsers();
  successResponse(res, users);
}));

// ❌ 错误
router.get('/users', async (req, res) => {
  const users = await userService.getUsers();
  successResponse(res, users);
});
```

**检查方法：**
```bash
# 查找未使用 asyncHandler 的异步路由
grep -rn "router\.\(get\|post\|put\|delete\|patch\).*async.*=>" src/routes/ | grep -v "asyncHandler"
```

### 5.2 async/await

- [ ] 所有异步操作使用 `async/await`，不使用回调或裸 Promise
- [ ] 避免不必要的 `await`（如最后一个 return 语句）

---

## 6. 数据验证规范

### 6.1 输入验证

- [ ] 所有用户输入使用 `Validator.validate` 验证
- [ ] 验证 schema 定义在 types 文件中
- [ ] 验证失败自动抛出 BusinessError

```typescript
// ✅ 正确
const { phone, code } = Validator.validate(phoneLoginSchema, req.body);

// ❌ 错误
const { phone, code } = req.body;
if (!phone || !code) {
  throw new Error('参数错误');
}
```

---

## 7. 数据库操作规范

### 7.1 模型使用

- [ ] 使用项目特定的数据库连接
- [ ] 通过 `databaseManager.getConnection(projectName)` 获取连接
- [ ] 使用模型工厂函数（如 `getUserModel(connection)`）

### 7.2 查询优化

- [ ] 避免 N+1 查询问题
- [ ] 使用 `.select()` 只查询需要的字段
- [ ] 使用 `.lean()` 返回普通对象（如果不需要 Mongoose 文档方法）
- [ ] 为常用查询字段添加索引

---

## 8. 安全规范

### 8.1 认证授权

- [ ] 需要认证的路由使用 `authenticate` 中间件
- [ ] 需要特定角色的路由使用 `requireRole` 中间件
- [ ] 需要项目权限的路由使用 `requireProject` 中间件

### 8.2 敏感信息

- [ ] 密码、密钥等敏感信息不出现在代码中
- [ ] 使用环境变量存储敏感配置
- [ ] 日志中不记录敏感信息（密码、token 等）
- [ ] API 响应中不返回敏感字段（如密码哈希）

### 8.3 输入安全

- [ ] 防止 SQL/NoSQL 注入（使用参数化查询）
- [ ] 防止 XSS 攻击（输入验证和输出转义）
- [ ] 防止 CSRF 攻击（使用 CSRF token）

---

## 9. 性能规范

### 9.1 数据库查询

- [ ] 避免在循环中执行数据库查询
- [ ] 使用批量操作（`insertMany`, `updateMany` 等）
- [ ] 合理使用分页（避免一次查询大量数据）

### 9.2 缓存使用

- [ ] 频繁访问的数据使用 Redis 缓存
- [ ] 设置合理的缓存过期时间
- [ ] 数据更新时清除相关缓存

---

## 10. 代码风格规范

### 10.1 命名规范

- [ ] 变量和函数使用 camelCase：`getUserInfo`
- [ ] 类和接口使用 PascalCase：`UserService`
- [ ] 常量使用 UPPER_SNAKE_CASE：`ERROR_CODES`
- [ ] 私有属性使用 `_` 前缀：`_privateMethod`
- [ ] 布尔变量使用 `is/has/can` 前缀：`isActive`, `hasPermission`

### 10.2 文件组织

- [ ] 一个文件只导出一个主要的类或函数
- [ ] 相关的类型定义放在同一个 types 文件中
- [ ] 文件名与导出的类/函数名一致（转为 kebab-case）

### 10.3 导入顺序

```typescript
// 1. Node.js 内置模块
import * as fs from 'fs';

// 2. 第三方模块
import { Router } from 'express';

// 3. 项目内部模块（绝对路径）
import { BusinessError } from '../../../shared/errors/BusinessError';

// 4. 类型导入
import type { IUser } from '../types/user.types';
```

---

## 11. 测试规范

### 11.1 单元测试

- [ ] 核心业务逻辑有单元测试覆盖
- [ ] 测试文件命名：`*.test.ts` 或 `*.spec.ts`
- [ ] 测试用例清晰描述测试场景

### 11.2 集成测试

- [ ] API 端点有集成测试
- [ ] 测试覆盖正常流程和异常流程
- [ ] 测试数据独立，不依赖外部状态

---

## 12. Git 提交规范

### 12.1 提交信息

- [ ] 使用约定式提交格式：`type(scope): description`
- [ ] type 类型：feat, fix, docs, style, refactor, test, chore
- [ ] 描述清晰、简洁，说明改动内容

```
feat(auth): 添加微信登录功能
fix(shop): 修复店铺列表分页错误
docs(readme): 更新部署文档
```

### 12.2 提交内容

- [ ] 每次提交只包含一个逻辑改动
- [ ] 提交前运行 `npm run lint` 和 `npm run test`
- [ ] 不提交调试代码、console.log、注释掉的代码

---

## 13. 文档规范

### 13.1 API 文档

- [ ] 所有 API 端点有 Swagger 注释
- [ ] 包含请求参数、响应格式、错误码说明
- [ ] 提供请求示例

### 13.2 README

- [ ] 项目说明清晰
- [ ] 包含安装、配置、运行步骤
- [ ] 列出主要功能和技术栈

---

## 快速检查命令

```bash
# 1. TypeScript 类型检查
npx tsc --noEmit

# 2. 查找缺少文件头注释的文件
find src -name "*.ts" -type f -exec sh -c 'head -5 "$1" | grep -q "^/\*\*" || echo "$1"' _ {} \;

# 3. 查找未使用 asyncHandler 的异步路由
grep -rn "router\.\(get\|post\|put\|delete\|patch\).*async" src/routes/ | grep -v "asyncHandler"

# 4. 查找可能的 console.log（应该使用 logger）
grep -rn "console\." src/ --include="*.ts"

# 5. 查找可能的 any 类型
grep -rn ": any" src/ --include="*.ts"

# 6. 运行 ESLint（如果配置了）
npm run lint

# 7. 运行测试
npm run test
```

---

## 审查流程建议

1. **自我审查**：提交前使用本清单自查
2. **代码审查**：团队成员使用本清单进行 Code Review
3. **定期审计**：每月运行快速检查命令，发现并修复问题
4. **持续改进**：根据实际情况更新本清单

---

## 附录：常见问题

### Q: 什么时候可以不使用 asyncHandler？

A: 只有在以下情况下可以不使用：
- 中间件本身就是同步的（如 `express.json()`）
- 已经在内部处理了所有异常

### Q: 什么时候可以使用 any 类型？

A: 只有在以下情况下可以使用，并且必须添加注释说明：
- 处理第三方库的未知类型
- 动态类型确实无法确定
- 临时代码（必须添加 TODO 注释）

### Q: 如何处理遗留代码？

A: 遵循"童子军规则"：
- 修改文件时，顺便改进该文件的规范性
- 不要一次性重构大量代码
- 优先改进核心模块和频繁修改的文件

---

**最后更新：** 2026-05-17
**维护者：** 开发团队
