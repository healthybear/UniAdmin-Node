# Waisik 探店小程序 API 文档

## 概述

Waisik 是一个探店小程序后台系统，提供店铺管理、探店笔记、收藏点赞等功能。

**基础 URL**: `http://localhost:3000/api/v1/waisik`

**认证方式**: JWT Bearer Token

## 认证

大部分接口需要在请求头中携带 JWT token：

```
Authorization: Bearer <your_token>
```

## 通用响应格式

### 成功响应
```json
{
  "success": true,
  "data": { ... },
  "message": "操作成功"
}
```

### 错误响应
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "错误描述"
  }
}
```

### 分页响应
```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "total": 100,
      "pageNum": 1,
      "pageSize": 10,
      "totalPages": 10
    }
  }
}
```

## API 接口

### 1. 店铺管理

#### 1.1 获取店铺列表

**接口**: `GET /shops`

**权限**: 公开

**查询参数**:
- `pageNum` (number, 可选): 页码，默认 1
- `pageSize` (number, 可选): 每页数量，默认 10
- `categoryId` (string, 可选): 分类 ID
- `keyword` (string, 可选): 搜索关键词
- `lat` (number, 可选): 纬度（用于附近搜索）
- `lng` (number, 可选): 经度（用于附近搜索）
- `radius` (number, 可选): 搜索半径（米），默认 5000
- `sortBy` (string, 可选): 排序方式，可选值：`distance`、`rating`、`reviewCount`、`createdAt`

**响应示例**:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "name": "星巴克咖啡",
        "address": "深圳市南山区科技园",
        "location": {
          "type": "Point",
          "coordinates": [113.9547, 22.5431]
        },
        "category": {
          "_id": "507f1f77bcf86cd799439012",
          "name": "咖啡厅"
        },
        "images": ["/uploads/waisik/shop1.jpg"],
        "description": "环境优雅的咖啡店",
        "rating": 4.5,
        "reviewCount": 128,
        "favoriteCount": 56,
        "likeCount": 89,
        "distance": 1200,
        "isFavorited": false,
        "isLiked": false
      }
    ],
    "pagination": {
      "total": 50,
      "pageNum": 1,
      "pageSize": 10,
      "totalPages": 5
    }
  }
}
```

#### 1.2 获取店铺详情

**接口**: `GET /shops/:id`

**权限**: 公开

**路径参数**:
- `id` (string): 店铺 ID

**响应示例**:
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "星巴克咖啡",
    "address": "深圳市南山区科技园",
    "location": {
      "type": "Point",
      "coordinates": [113.9547, 22.5431]
    },
    "category": {
      "_id": "507f1f77bcf86cd799439012",
      "name": "咖啡厅"
    },
    "images": ["/uploads/waisik/shop1.jpg"],
    "description": "环境优雅的咖啡店",
    "phone": "0755-12345678",
    "businessHours": "09:00-22:00",
    "averagePrice": 35,
    "rating": 4.5,
    "reviewCount": 128,
    "favoriteCount": 56,
    "likeCount": 89,
    "tags": [
      { "name": "环境好", "count": 45 },
      { "name": "咖啡香", "count": 38 }
    ],
    "isFavorited": false,
    "isLiked": false,
    "recentRecords": [
      {
        "_id": "507f1f77bcf86cd799439013",
        "content": "咖啡很好喝",
        "rating": 5,
        "images": ["/uploads/waisik/record1.jpg"],
        "user": {
          "_id": "507f1f77bcf86cd799439014",
          "nickname": "张三",
          "avatar": "/uploads/avatar.jpg"
        },
        "createdAt": "2026-05-10T10:00:00.000Z"
      }
    ]
  }
}
```

#### 1.3 创建店铺

**接口**: `POST /shops`

**权限**: 需要认证

**请求体**:
```json
{
  "name": "星巴克咖啡",
  "address": "深圳市南山区科技园",
  "location": {
    "type": "Point",
    "coordinates": [113.9547, 22.5431]
  },
  "categoryId": "507f1f77bcf86cd799439012",
  "images": ["/uploads/waisik/shop1.jpg"],
  "description": "环境优雅的咖啡店",
  "phone": "0755-12345678",
  "businessHours": "09:00-22:00",
  "averagePrice": 35
}
```

#### 1.4 更新店铺

**接口**: `PUT /shops/:id`

**权限**: 需要认证

**请求体**: 同创建店铺（所有字段可选）

#### 1.5 删除店铺

**接口**: `DELETE /shops/:id`

**权限**: 需要认证

### 2. 探店笔记

#### 2.1 获取笔记列表

**接口**: `GET /explore-records`

**权限**: 公开

**查询参数**:
- `pageNum` (number, 可选): 页码
- `pageSize` (number, 可选): 每页数量
- `shopId` (string, 可选): 店铺 ID
- `userId` (string, 可选): 用户 ID

#### 2.2 获取笔记详情

**接口**: `GET /explore-records/:id`

**权限**: 公开

#### 2.3 发布笔记

**接口**: `POST /explore-records`

**权限**: 需要认证

**请求体**:
```json
{
  "shopId": "507f1f77bcf86cd799439011",
  "content": "咖啡很好喝，环境也不错",
  "rating": 5,
  "images": ["/uploads/waisik/record1.jpg"],
  "tags": ["环境好", "咖啡香"]
}
```

#### 2.4 更新笔记

**接口**: `PUT /explore-records/:id`

**权限**: 需要认证（仅作者）

#### 2.5 删除笔记

**接口**: `DELETE /explore-records/:id`

**权限**: 需要认证（仅作者）

### 3. 分类管理

#### 3.1 获取分类列表

**接口**: `GET /categories`

**权限**: 公开

**响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439012",
      "name": "咖啡厅",
      "icon": "/uploads/icons/coffee.png",
      "sortOrder": 1,
      "shopCount": 45
    }
  ]
}
```

#### 3.2 创建分类

**接口**: `POST /categories`

**权限**: 需要认证

**请求体**:
```json
{
  "name": "咖啡厅",
  "icon": "/uploads/icons/coffee.png",
  "sortOrder": 1
}
```

### 4. 收藏功能

#### 4.1 收藏店铺

**接口**: `POST /favorites`

**权限**: 需要认证

**请求体**:
```json
{
  "shopId": "507f1f77bcf86cd799439011"
}
```

#### 4.2 取消收藏

**接口**: `DELETE /favorites/:shopId`

**权限**: 需要认证

#### 4.3 获取我的收藏

**接口**: `GET /favorites/my`

**权限**: 需要认证

**查询参数**:
- `pageNum` (number, 可选): 页码
- `pageSize` (number, 可选): 每页数量

#### 4.4 检查收藏状态

**接口**: `GET /favorites/check/:shopId`

**权限**: 需要认证

### 5. 点赞功能

#### 5.1 点赞

**接口**: `POST /likes`

**权限**: 需要认证

**请求体**:
```json
{
  "targetType": "shop",
  "targetId": "507f1f77bcf86cd799439011"
}
```

**说明**: `targetType` 可选值：`shop`（店铺）、`explore_record`（探店笔记）

#### 5.2 取消点赞

**接口**: `DELETE /likes/:targetType/:targetId`

**权限**: 需要认证

#### 5.3 检查点赞状态

**接口**: `GET /likes/check/:targetType/:targetId`

**权限**: 需要认证

### 6. 用户信息

#### 6.1 获取用户信息

**接口**: `GET /users/:id`

**权限**: 公开

**响应示例**:
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439014",
    "nickname": "张三",
    "avatar": "/uploads/avatar.jpg",
    "stats": {
      "recordCount": 15,
      "favoriteCount": 23,
      "likeCount": 45
    }
  }
}
```

#### 6.2 获取我的信息

**接口**: `GET /users/me`

**权限**: 需要认证

### 7. 图片上传

#### 7.1 上传图片

**接口**: `POST /upload/image`

**权限**: 需要认证

**请求类型**: `multipart/form-data`

**请求参数**:
- `image` (file): 图片文件

**响应示例**:
```json
{
  "success": true,
  "data": {
    "url": "/uploads/waisik/1234567890.jpg"
  }
}
```

**限制**:
- 支持格式：JPEG、PNG、WebP
- 最大大小：5MB

## 错误码

| 错误码 | 说明 |
|--------|------|
| `UNAUTHORIZED` | 未授权，需要登录 |
| `FORBIDDEN` | 无权限访问 |
| `NOT_FOUND` | 资源不存在 |
| `VALIDATION_ERROR` | 参数验证失败 |
| `DUPLICATE_ERROR` | 重复操作（如重复收藏） |
| `INTERNAL_ERROR` | 服务器内部错误 |

## 数据模型

### 店铺 (Shop)
- `_id`: 店铺 ID
- `name`: 店铺名称
- `address`: 地址
- `location`: 地理位置（GeoJSON Point）
- `category`: 分类
- `images`: 图片数组
- `description`: 描述
- `phone`: 电话
- `businessHours`: 营业时间
- `averagePrice`: 人均消费
- `rating`: 评分（0-5）
- `reviewCount`: 评价数
- `favoriteCount`: 收藏数
- `likeCount`: 点赞数
- `status`: 状态（active/inactive）

### 探店笔记 (ExploreRecord)
- `_id`: 笔记 ID
- `shop`: 店铺 ID
- `user`: 用户 ID
- `content`: 内容
- `rating`: 评分（1-5）
- `images`: 图片数组
- `tags`: 标签数组
- `likeCount`: 点赞数
- `status`: 状态

### 分类 (Category)
- `_id`: 分类 ID
- `name`: 分类名称
- `icon`: 图标
- `sortOrder`: 排序
- `shopCount`: 店铺数量

## 开发说明

### 本地开发

1. 安装依赖：
```bash
pnpm install
```

2. 配置环境变量（`.env`）：
```
MONGODB_URI=mongodb://username:password@host:port
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your-secret-key
```

3. 启动服务：
```bash
pnpm dev
```

### 测试

使用 curl 或 Postman 测试接口：

```bash
# 获取店铺列表
curl http://localhost:3000/api/v1/waisik/shops

# 获取分类列表
curl http://localhost:3000/api/v1/waisik/categories

# 创建店铺（需要 token）
curl -X POST http://localhost:3000/api/v1/waisik/shops \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"测试店铺","address":"测试地址",...}'
```

## 注意事项

1. **地理位置查询**：使用 MongoDB 2dsphere 索引，坐标格式为 `[经度, 纬度]`
2. **图片上传**：图片存储在 `public/uploads/waisik/` 目录
3. **认证机制**：使用 JWT token，token 有效期为 15 分钟
4. **数据库隔离**：Waisik 使用独立数据库 `waisik_db`
5. **分页默认值**：pageNum=1, pageSize=10
