# 路由统一调整总结

## 调整决策

根据用户决策，进行了以下调整：

1. ✅ **探店笔记路由统一为**: `/explore-records`
2. ✅ **baseURL 配置方式**: 包含 `/api/v1/waisik` 前缀
3. ✅ **前端接口调用**: 使用相对路径（如 `/shops`）

---

## 已完成的调整

### 1. 后端设计文档更新

**文件**: `openspec/changes/waisik-backend/design.md`

**调整内容**：
- ✅ 架构图中的路由：`/reviews` → `/explore-records`
- ✅ 架构图中的服务：`review.service.ts` → `explore-record.service.ts`
- ✅ 数据库集合名：`reviews` → `explore_records`
- ✅ 数据模型名：`Review` → `ExploreRecord`
- ✅ 接口类型名：`IReview` → `IExploreRecord`
- ✅ API 路由：`/api/v1/waisik/reviews` → `/api/v1/waisik/explore-records`
- ✅ 点赞目标类型：`'shop' | 'review'` → `'shop' | 'explore_record'`
- ✅ 技术决策中的引用：所有 `Review` → `ExploreRecord`
- ✅ 聚合查询示例：`db.reviews` → `db.explore_records`

### 2. API 路由对照表更新

**文件**: `openspec/changes/waisik-backend/API_ROUTES_MAPPING.md`

**调整内容**：
- ✅ 更新 baseURL 配置说明（包含 `/api/v1/waisik` 前缀）
- ✅ 探店笔记路由统一为 `/explore-records`
- ✅ 删除"路由不一致问题"警告
- ✅ 点赞 targetType 更新为 `'shop' | 'explore_record'`
- ✅ 用户笔记路由更新为 `/users/:id/explore-records`
- ✅ 标记用户接口文件已创建

### 3. 前端类型定义更新

**文件**: `E:\workspace\mini-program-monorepo\apps\waisik\src\api\types\like.ts`

**调整内容**：
- ✅ `LikeTargetType`: `'shop' | 'review'` → `'shop' | 'explore_record'`

### 4. 前端接口文件更新

**文件**: `E:\workspace\mini-program-monorepo\apps\waisik\src\api\user.ts`

**调整内容**：
- ✅ `getUserReviews()` 路由：`/users/${id}/reviews` → `/users/${id}/explore-records`

---

## 命名规范总结

### 后端

| 层级 | 命名 | 示例 |
|------|------|------|
| 路由 | `/explore-records` | `GET /api/v1/waisik/explore-records` |
| 数据库集合 | `explore_records` | `db.explore_records.find()` |
| Model 类名 | `ExploreRecord` | `class ExploreRecord extends Model` |
| 接口类型 | `IExploreRecord` | `interface IExploreRecord` |
| Service 文件 | `explore-record.service.ts` | `class ExploreRecordService` |
| Controller 文件 | `explore-record.controller.ts` | `class ExploreRecordController` |
| Routes 文件 | `explore-record.routes.ts` | `router.get('/explore-records')` |

### 前端

| 层级 | 命名 | 示例 |
|------|------|------|
| API 文件 | `record.ts` | `export function getRecordList()` |
| 类型文件 | `record.ts` | `export interface IExploreRecord` |
| 接口调用 | `/explore-records` | `http.get('/explore-records')` |

### 点赞目标类型

| 目标 | targetType 值 |
|------|---------------|
| 店铺 | `'shop'` |
| 探店笔记 | `'explore_record'` |

---

## 环境变量配置

### 前端配置

```bash
# .env.development
VITE_SERVER_BASEURL=http://localhost:3000/api/v1/waisik

# .env.production
VITE_SERVER_BASEURL=https://api.example.com/api/v1/waisik
```

### 后端配置

```typescript
// src/projects/waisik/config/index.ts
export default {
  projectName: 'waisik',
  database: 'waisik_db',
  routes: {
    prefix: '/api/v1/waisik'
  }
}
```

---

## 请求示例

### 前端调用

```typescript
// 获取探店笔记列表
const records = await getRecordList({
  pageNum: 1,
  pageSize: 20
})
```

### 实际请求

```
GET http://localhost:3000/api/v1/waisik/explore-records?pageNum=1&pageSize=20
```

### 请求流程

1. 前端调用：`http.get('/explore-records', { params })`
2. 拦截器拼接 baseURL：`http://localhost:3000/api/v1/waisik/explore-records`
3. 拦截器添加 query 参数：`?pageNum=1&pageSize=20`
4. 拦截器注入 token：`Authorization: Bearer ${token}`
5. 发送请求到后端

---

## 后续工作

### 1. 后端实施

按照 `tasks.md` 的任务清单实施后端代码，注意：

- Model 文件命名：`ExploreRecord.ts`
- Service 文件命名：`explore-record.service.ts`
- Controller 文件命名：`explore-record.controller.ts`
- Routes 文件命名：`explore-record.routes.ts`
- 数据库集合名：`explore_records`
- 路由路径：`/explore-records`

### 2. 前后端联调

- 确认 baseURL 配置正确
- 测试所有接口的请求和响应
- 验证认证机制正常工作
- 测试点赞功能（shop 和 explore_record）

### 3. 文档同步

- 更新 tasks.md 中的文件名和路由
- 确保所有文档使用统一的命名

---

## 检查清单

- [x] 后端设计文档已更新
- [x] API 路由对照表已更新
- [x] 前端类型定义已更新
- [x] 前端接口文件已更新
- [x] 命名规范已明确
- [x] 环境变量配置已说明
- [ ] 后端代码实施（待进行）
- [ ] 前后端联调测试（待进行）
