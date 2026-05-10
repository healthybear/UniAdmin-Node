# Waisik 后台设计文档

## 架构设计

### 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                    Express Application                       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  全局路由 (src/routes/index.ts)                              │
│  ├─ /health          → 健康检查                              │
│  ├─ /auth            → 认证登录（共享）                       │
│  ├─ /devices         → 设备管理（共享）                       │
│  ├─ /api/v1/demo     → Demo 项目                            │
│  └─ /api/v1/waisik   → Waisik 项目 ✨ NEW                   │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              Waisik 项目结构                                  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  config/                                                     │
│  ├─ projectName: 'waisik'                                   │
│  ├─ database: 'waisik_db'                                   │
│  └─ prefix: '/api/v1/waisik'                                │
│                                                              │
│  routes/                                                     │
│  ├─ /shops           → 店铺管理                              │
│  ├─ /explore-records → 探店笔记                              │
│  ├─ /favorites       → 收藏管理                              │
│  ├─ /likes           → 点赞管理                              │
│  ├─ /categories      → 分类管理                              │
│  ├─ /users           → 用户信息                              │
│  └─ /upload          → 图片上传                              │
│                                                              │
│  services/                                                   │
│  ├─ shop.service.ts           → 店铺业务逻辑                 │
│  ├─ explore-record.service.ts → 笔记业务逻辑                 │
│  ├─ upload.service.ts         → 图片上传                     │
│  └─ location.service.ts       → 地理位置查询                 │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   数据库 (MongoDB)                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  waisik_db                                                   │
│  ├─ shops          → 店铺集合                                │
│  ├─ explore_records → 探店笔记集合                           │
│  ├─ categories     → 分类集合                                │
│  ├─ favorites      → 收藏集合                                │
│  ├─ likes          → 点赞集合                                │
│  └─ users          → 用户集合                                │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 数据模型设计

### Shop（店铺）

```typescript
interface IShop {
  name: string;                    // 店铺名称
  category: ObjectId;              // 分类 ID
  location: {
    type: 'Point';                 // GeoJSON 类型
    coordinates: [number, number]; // [经度, 纬度]
    address: string;               // 详细地址
    city: string;                  // 城市
    district?: string;             // 区域
  };
  images: string[];                // 图片 URLs
  coverImage?: string;             // 封面图
  description: string;             // 店铺描述
  tags: string[];                  // 标签（如：网红店、咖啡、甜品）
  avgRating: number;               // 平均评分（0-5）
  reviewCount: number;             // 评价数量
  likeCount: number;               // 点赞数量
  favoriteCount: number;           // 收藏数量
  businessHours?: string;          // 营业时间
  phone?: string;                  // 联系电话
  status: 'active' | 'inactive';   // 状态
  createdBy: ObjectId;             // 创建者 ID
  createdAt: Date;
  updatedAt: Date;
}

// 索引
- location: 2dsphere（地理位置索引）
- category: 1
- status: 1
- createdAt: -1
- avgRating: -1
- reviewCount: -1
```

### ExploreRecord（探店笔记）

```typescript
interface IExploreRecord {
  // === 关联（用于查询和聚合）===
  shop: ObjectId;                  // 关联店铺
  user: ObjectId;                  // 用户 ID
  
  // === 快照（冗余，用于列表展示，避免 JOIN）===
  restaurantName: string;          // 店铺名称快照
  restaurantAddress: string;       // 店铺地址快照
  userName: string;                // 用户名快照
  userAvatar: string;              // 用户头像快照
  
  // === 探店内容 ===
  foodName?: string;               // 食物名称（可选）
  rating: number;                  // 评分（1-5）
  images: string[];                // 图片 URLs
  tags: string[];                  // 标签（如：['环境好', '服务好', '性价比高']）
  content?: string;                // 笔记内容（可选）
  price?: number;                  // 人均价格（可选）
  location?: {                     // 位置信息（可选）
    latitude: number;
    longitude: number;
    address?: string;
  };
  
  // === 统计 ===
  likeCount: number;               // 点赞数
  
  // === 时间和状态 ===
  visitDate?: Date;                // 探店日期（可选）
  status: 'published' | 'draft' | 'deleted'; // 状态
  createdAt: Date;
  updatedAt: Date;
}

// 索引
- shop: 1, createdAt: -1
- user: 1, createdAt: -1
- status: 1
- likeCount: -1
```

### Category（分类）

```typescript
interface ICategory {
  name: string;                    // 分类名称
  icon?: string;                   // 图标 URL
  sort: number;                    // 排序
  status: 'active' | 'inactive';   // 状态
  createdAt: Date;
  updatedAt: Date;
}

// 索引
- status: 1, sort: 1
```

### Favorite（收藏）

```typescript
interface IFavorite {
  user: ObjectId;                  // 用户 ID
  shop: ObjectId;                  // 店铺 ID
  createdAt: Date;
}

// 索引
- user: 1, createdAt: -1
- shop: 1
- user: 1, shop: 1（唯一索引，防止重复收藏）
```

### Like（点赞）

```typescript
interface ILike {
  user: ObjectId;                           // 用户 ID
  targetType: 'shop' | 'explore_record';    // 目标类型
  targetId: ObjectId;                       // 目标 ID
  createdAt: Date;
}

// 索引
- user: 1, targetType: 1, targetId: 1（唯一索引，防止重复点赞）
- targetType: 1, targetId: 1
```

## API 设计

### 店铺管理

```
GET    /api/v1/waisik/shops
查询参数：
  - page: 页码（默认 1）
  - limit: 每页数量（默认 20）
  - category: 分类 ID
  - keyword: 搜索关键词
  - lat, lng, radius: 地理位置搜索（纬度、经度、半径/米）
  - sortBy: 排序方式（rating, reviewCount, createdAt）
响应：{ shops: [], total: number, page: number, limit: number }

GET    /api/v1/waisik/shops/:id
响应：{ 
  shop: IShop, 
  tags: [{ name: string, count: number }],  // 该店铺的标签统计（从所有笔记聚合）
  isFavorited: boolean, 
  isLiked: boolean 
}

POST   /api/v1/waisik/shops
请求体：{ name, category, location, images, description, tags, ... }
需要认证

PUT    /api/v1/waisik/shops/:id
请求体：部分字段更新
需要认证，仅创建者可更新

DELETE /api/v1/waisik/shops/:id
需要认证，仅创建者可删除
```

### 探店笔记

### 探店笔记

```
GET    /api/v1/waisik/explore-records
查询参数：
  - pageNum, pageSize
  - shop: 店铺 ID
  - user: 用户 ID
  - sortBy: 排序方式（likeCount, createdAt, rating）
  - sortOrder: 排序顺序（asc, desc）
响应：{ 
  records: [
    {
      id, userId, userName, userAvatar,  // 用户信息（快照）
      restaurantId, restaurantName, restaurantAddress,  // 店铺信息（快照）
      foodName, rating, images, tags, content, price, location,
      likeCount, createdAt, updatedAt
    }
  ], 
  total: number, 
  pageNum: number, 
  pageSize: number 
}

GET    /api/v1/waisik/explore-records/:id
响应：{ record: IExploreRecord, isLiked: boolean }

POST   /api/v1/waisik/explore-records
请求体：{ 
  restaurantId,  // 店铺 ID（必需，用于关联）
  restaurantName,  // 店铺名称（必需）
  restaurantAddress,  // 店铺地址（必需）
  foodName, rating, images, tags, content, price, location 
}
需要认证
说明：创建时自动从 User 获取用户信息快照

PUT    /api/v1/waisik/explore-records/:id
请求体：{ restaurantName, restaurantAddress, foodName, rating, images, tags, content, price, location }
需要认证，仅作者可更新
说明：更新时不修改用户信息快照

DELETE /api/v1/waisik/explore-records/:id
需要认证，仅作者可删除
```

### 收藏管理

```
GET    /api/v1/waisik/favorites
查询参数：page, limit
响应：{ favorites: [{ shop: IShop, createdAt }], total, page, limit }
需要认证

POST   /api/v1/waisik/favorites
请求体：{ shop: shopId }
需要认证

DELETE /api/v1/waisik/favorites/:shopId
需要认证
```

### 点赞管理

```
POST   /api/v1/waisik/likes
请求体：{ targetType: 'shop' | 'explore_record', targetId }
需要认证

DELETE /api/v1/waisik/likes
查询参数：targetType, targetId
需要认证
```

### 分类管理

```
GET    /api/v1/waisik/categories
响应：{ categories: ICategory[] }
```

### 用户信息

```
GET    /api/v1/waisik/users/:id
响应：{ user: { id, nickname, avatarUrl }, stats: { reviewCount, favoriteCount } }

GET    /api/v1/waisik/users/:id/reviews
查询参数：page, limit
响应：{ reviews: [], total, page, limit }

GET    /api/v1/waisik/users/:id/favorites
查询参数：page, limit
响应：{ favorites: [], total, page, limit }
```

### 图片上传

```
POST   /api/v1/waisik/upload/image
请求体：multipart/form-data, field: image
响应：{ url: string }
需要认证
限制：最大 5MB，支持 jpg/png/webp
```

## 技术决策

### 1. 数据快照 vs 关联查询

**方案**：ExploreRecord 模型同时保存关联和快照

```typescript
// ExploreRecord 中同时保存
{
  shop: ObjectId,  // 用于关联查询和聚合
  restaurantName: string,  // 用于列表展示
  restaurantAddress: string,
  user: ObjectId,  // 用于关联查询
  userName: string,  // 用于列表展示
  userAvatar: string
}
```

**优点**：
- 性能：列表查询不需要 JOIN，避免 N+1 查询
- 历史一致性：即使店铺改名或用户改名，历史笔记仍显示当时的信息
- 简化前端：前端获取列表时直接有完整展示数据

**实现**：
- 创建笔记时，从 Shop 和 User 模型获取快照信息并保存
- 更新笔记时，不修改快照信息（保持历史一致性）
- 如需最新信息，通过 `shop` 或 `user` 字段关联查询

### 2. 标签统计

**方案**：标签存储在 ExploreRecord 中，count 通过聚合计算

```typescript
// ExploreRecord 中存储
tags: string[]  // ['环境好', '服务好', '性价比高']

// 店铺详情 API 返回标签统计
GET /shops/:id
Response: {
  shop: IShop,
  tags: [
    { name: '环境好', count: 15 },  // 该店铺被打上此标签的次数
    { name: '服务好', count: 12 },
    { name: '性价比高', count: 8 }
  ]
}
```

**聚合查询实现**：
```typescript
// 获取某店铺的标签统计
db.explore_records.aggregate([
  { $match: { shop: shopId, status: 'published' } },
  { $unwind: '$tags' },
  { $group: { _id: '$tags', count: { $sum: 1 } } },
  { $sort: { count: -1 } },
  { $limit: 10 },
  { $project: { name: '$_id', count: 1, _id: 0 } }
])
])
```

**为什么不存储 count？**
- 实时性：每次发布/删除笔记都要更新，容易不一致
- 灵活性：可以按时间范围、状态等条件动态统计
- 简单性：避免维护额外的统计表

### 3. 地理位置查询

**方案**：使用 MongoDB 的 2dsphere 索引

```typescript
// 创建地理位置索引
shopSchema.index({ location: '2dsphere' });

// 查询附近的店铺
const shops = await Shop.find({
  location: {
    $near: {
      $geometry: {
        type: 'Point',
        coordinates: [lng, lat]
      },
      $maxDistance: radius // 米
    }
  }
});
```

### 4. 图片上传

**方案**：先实现本地存储，预留 OSS 接口

```typescript
// upload.service.ts
class UploadService {
  async uploadImage(file: Express.Multer.File): Promise<string> {
    // 阶段 1：本地存储到 public/uploads/
    // 阶段 2：可扩展为上传到阿里云 OSS / 腾讯云 COS
  }
}
```

### 5. 计数字段更新

**方案**：使用 MongoDB 原子操作

```typescript
// 点赞时更新计数
await Shop.findByIdAndUpdate(shopId, { $inc: { likeCount: 1 } });
await ExploreRecord.findByIdAndUpdate(recordId, { $inc: { likeCount: 1 } });

// 评价时更新平均分和计数
// 使用聚合管道重新计算 avgRating
```

### 6. 认证集成

**方案**：复用现有的 JWT 中间件

```typescript
// routes/shop.routes.ts
import { authenticate } from '../../../shared/middlewares/authenticate';

router.post('/shops', authenticate, shopController.create);
```

## 性能优化

1. **数据库索引**：为常用查询字段创建索引
2. **分页查询**：所有列表接口支持分页
3. **字段投影**：列表查询只返回必要字段
4. **缓存策略**：分类列表可使用 Redis 缓存（后期优化）
5. **图片压缩**：上传时自动压缩图片（后期优化）

## 安全考虑

1. **认证保护**：所有写操作需要认证
2. **权限校验**：用户只能修改/删除自己创建的内容
3. **输入验证**：使用 Zod 验证所有输入
4. **文件上传限制**：限制文件大小和类型
5. **SQL 注入防护**：使用 Mongoose 自动防护
6. **XSS 防护**：前端渲染时转义用户输入

## 扩展性考虑

1. **图片存储**：预留 OSS 接口，方便后续迁移
2. **缓存层**：预留 Redis 缓存接口
3. **搜索功能**：预留全文搜索接口（Elasticsearch）
4. **消息推送**：预留推送服务接口
5. **数据统计**：预留统计分析接口
