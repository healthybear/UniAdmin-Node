# API 路由对照表

## 前端配置

**BaseURL**: 从环境变量 `VITE_SERVER_BASEURL` 获取

**推荐配置**: `VITE_SERVER_BASEURL=http://localhost:3000/api/v1/waisik`

**完整请求 URL**: `{VITE_SERVER_BASEURL}{接口路径}`

例如：
- 前端调用：`http.get('/shops')`
- 实际请求：`http://localhost:3000/api/v1/waisik/shops`

---

## 路由对照表

### 1. 店铺相关 (Shop)

| 功能 | 前端调用 | 完整路由 | HTTP 方法 | 认证 |
|------|---------|---------|-----------|------|
| 获取店铺列表 | `getShopList()` | `/api/v1/waisik/shops` | GET | 否 |
| 获取店铺详情 | `getShopDetail(id)` | `/api/v1/waisik/shops/:id` | GET | 否 |
| 创建店铺 | `createShop(data)` | `/api/v1/waisik/shops` | POST | **是** |
| 更新店铺 | `updateShop(id, data)` | `/api/v1/waisik/shops/:id` | PUT | **是** |
| 删除店铺 | `deleteShop(id)` | `/api/v1/waisik/shops/:id` | DELETE | **是** |

**前端文件**: `src/api/shop.ts`

**查询参数** (getShopList):
- `pageNum`: 页码
- `pageSize`: 每页数量
- `categoryId`: 分类 ID（可选）
- `keyword`: 搜索关键词（可选）
- `lat`, `lng`, `radius`: 地理位置搜索（可选）
- `sortBy`: 排序方式（可选）

**响应格式** (getShopDetail):
```typescript
{
  shop: IShop,
  tags: [{ name: string, count: number }],  // 标签统计
  isFavorited: boolean,
  isLiked: boolean
}
```

---

### 2. 探店笔记相关 (ExploreRecord)

| 功能 | 前端调用 | 完整路由 | HTTP 方法 | 认证 |
|------|---------|---------|-----------|------|
| 获取笔记列表 | `getRecordList()` | `/api/v1/waisik/explore-records` | GET | 否 |
| 获取笔记详情 | `getRecordDetail(id)` | `/api/v1/waisik/explore-records/:id` | GET | 否 |
| 创建笔记 | `createRecord(data)` | `/api/v1/waisik/explore-records` | POST | **是** |
| 更新笔记 | `updateRecord(id, data)` | `/api/v1/waisik/explore-records/:id` | PUT | **是** |
| 删除笔记 | `deleteRecord(id)` | `/api/v1/waisik/explore-records/:id` | DELETE | **是** |

**前端文件**: `src/api/record.ts`

**✅ 路由已统一**: 前后端都使用 `/explore-records`

---

### 3. 分类相关 (Category)

| 功能 | 前端调用 | 后端路由 | HTTP 方法 | 认证 |
|------|---------|---------|-----------|------|
| 获取分类列表 | `getCategoryList()` | `/api/v1/waisik/categories` | GET | 否 |

**前端文件**: `src/api/category.ts`

---

### 4. 收藏相关 (Favorite)

| 功能 | 前端调用 | 后端路由 | HTTP 方法 | 认证 |
|------|---------|---------|-----------|------|
| 获取收藏列表 | `getFavoriteList()` | `/api/v1/waisik/favorites` | GET | **是** |
| 收藏店铺 | `createFavorite(data)` | `/api/v1/waisik/favorites` | POST | **是** |
| 取消收藏 | `deleteFavorite(shopId)` | `/api/v1/waisik/favorites/:shopId` | DELETE | **是** |

**前端文件**: `src/api/favorite.ts`

---

### 5. 点赞相关 (Like)

| 功能 | 前端调用 | 后端路由 | HTTP 方法 | 认证 |
|------|---------|---------|-----------|------|
| 点赞 | `createLike(data)` | `/api/v1/waisik/likes` | POST | **是** |
| 取消点赞 | `deleteLike(params)` | `/api/v1/waisik/likes` | DELETE | **是** |

**前端文件**: `src/api/like.ts`

**请求参数**:
- `targetType`: 'shop' \| 'explore_record'
- `targetId`: 目标 ID

---

### 6. 图片上传 (Upload)

| 功能 | 前端调用 | 后端路由 | HTTP 方法 | 认证 |
|------|---------|---------|-----------|------|
| 上传图片 | `uploadImage(file)` | `/api/v1/waisik/upload/image` | POST | **是** |

**前端文件**: `src/api/upload.ts`

**请求格式**: `multipart/form-data`

**字段名**: `image`

**限制**: 最大 5MB，支持 jpg/png/webp

---

### 7. 用户信息 (User)

| 功能 | 前端调用 | 完整路由 | HTTP 方法 | 认证 |
|------|---------|---------|-----------|------|
| 获取用户信息 | `getUserInfo(id)` | `/api/v1/waisik/users/:id` | GET | 否 |
| 获取用户笔记 | `getUserReviews(id, params)` | `/api/v1/waisik/users/:id/explore-records` | GET | 否 |
| 获取用户收藏 | `getUserFavorites(id, params)` | `/api/v1/waisik/users/:id/favorites` | GET | 否 |

**前端文件**: `src/api/user.ts` ✅ 已创建

---

## 环境变量配置

前端需要在 `.env` 文件中配置：

```bash
# 开发环境
VITE_SERVER_BASEURL=http://localhost:3000/api/v1/waisik

# 生产环境
VITE_SERVER_BASEURL=https://api.example.com/api/v1/waisik
```

后端需要确保路由前缀为 `/api/v1/waisik`

---

## 认证机制

### Token 注入

所有需要认证的接口，前端会自动在请求头中注入 token：

```typescript
// src/http/interceptor.ts
options.header.Authorization = `Bearer ${token}`
```

### 认证失败处理

- 401 状态码触发 token 刷新（双 token 模式）
- 刷新失败后跳转登录页

---

## 总结

✅ **已完成**：
1. 探店笔记路由统一为 `/explore-records`
2. baseURL 配置包含 `/api/v1/waisik` 前缀
3. 前端接口文件已全部创建
4. 前后端路由完全对齐

🎯 **下一步**：
1. 开始实施后端代码（按照 tasks.md 的任务清单）
2. 前后端联调验证所有接口
