# 数据模型调整说明

## 调整原因

根据前端实际需求（`E:\workspace\mini-program-monorepo\apps\waisik\src\api\types\record.ts`），对后端数据模型进行了调整，以确保前后端数据结构对齐。

## 核心调整

### 1. Review 模型增加快照字段

**调整前**：
```typescript
interface IReview {
  shop: ObjectId;
  user: ObjectId;
  content: string;
  images: string[];
  rating: number;
  // ...
}
```

**调整后**：
```typescript
interface IReview {
  // === 关联（用于查询和聚合）===
  shop: ObjectId;
  user: ObjectId;
  
  // === 快照（冗余，用于列表展示）===
  restaurantName: string;
  restaurantAddress: string;
  userName: string;
  userAvatar: string;
  
  // === 探店内容 ===
  foodName?: string;
  rating: number;
  images: string[];
  tags: string[];
  content?: string;
  price?: number;
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  
  // === 统计 ===
  likeCount: number;
  
  // === 时间和状态 ===
  visitDate?: Date;
  status: 'published' | 'draft' | 'deleted';
  createdAt: Date;
  updatedAt: Date;
}
```

**原因**：
- 前端期望在探店记录列表中直接获取餐厅和用户信息，避免额外的关联查询
- 性能优化：避免 N+1 查询问题
- 历史一致性：即使店铺或用户信息后来被修改，历史笔记仍保留当时的信息

**实现要点**：
- 创建笔记时，从 Shop 和 User 模型获取快照信息并保存
- 更新笔记时，不修改快照信息（保持历史一致性）
- 保留 `shop` 和 `user` ObjectId 用于关联查询和聚合统计

### 2. 标签统计通过聚合计算

**前端期望**：
```typescript
interface IExploreTag {
  name: string;
  count: number;  // 该店铺被打上此标签的次数
}
```

**实现方案**：
- Review 中存储 `tags: string[]`（简单字符串数组）
- 标签的 `count` 不存储，通过 MongoDB 聚合查询实时计算
- 在店铺详情 API 中返回标签统计

**聚合查询示例**：
```typescript
db.reviews.aggregate([
  { $match: { shop: shopId, status: 'published' } },
  { $unwind: '$tags' },
  { $group: { _id: '$tags', count: { $sum: 1 } } },
  { $sort: { count: -1 } },
  { $limit: 10 },
  { $project: { name: '$_id', count: 1, _id: 0 } }
])
```

**优点**：
- 实时性：统计数据始终准确
- 灵活性：可以按时间范围、状态等条件动态统计
- 简单性：避免维护额外的统计表和更新逻辑

### 3. 字段调整

| 字段 | 调整前 | 调整后 | 说明 |
|------|--------|--------|------|
| `content` | 必需 | 可选 | 用户可能只打分不写内容 |
| `visitDate` | 必需 | 可选 | 用户可能不记得具体日期 |
| `foodName` | 不存在 | 新增（可选） | 记录具体吃的食物 |
| `price` | 不存在 | 新增（可选） | 记录人均价格 |
| `location` | 不存在 | 新增（可选） | 记录探店时的位置（可能与店铺位置不同） |

## API 调整

### 店铺详情 API

**调整后**：
```typescript
GET /api/v1/waisik/shops/:id

Response: {
  shop: IShop,
  tags: [
    { name: '环境好', count: 15 },
    { name: '服务好', count: 12 },
    { name: '性价比高', count: 8 }
  ],
  isFavorited: boolean,
  isLiked: boolean
}
```

### 探店笔记列表 API

**调整后**：
```typescript
GET /api/v1/waisik/reviews

Response: {
  reviews: [
    {
      id: string,
      userId: string,
      userName: string,        // 快照
      userAvatar: string,      // 快照
      restaurantId: string,
      restaurantName: string,  // 快照
      restaurantAddress: string, // 快照
      foodName?: string,
      rating: number,
      images: string[],
      tags: string[],  // 简单字符串数组，不带 count
      content?: string,
      price?: number,
      location?: ILocation,
      likeCount: number,
      createdAt: string,
      updatedAt: string
    }
  ],
  total: number,
  pageNum: number,
  pageSize: number
}
```

### 创建探店笔记 API

**调整后**：
```typescript
POST /api/v1/waisik/reviews

Request: {
  shop: string,  // 店铺 ID（必需）
  foodName?: string,
  rating: number,
  images: string[],
  tags: string[],
  content?: string,
  price?: number,
  location?: ILocation,
  visitDate?: string
}

说明：
- 创建时自动从 Shop 模型获取 restaurantName 和 restaurantAddress
- 创建时自动从 User 模型获取 userName 和 userAvatar
```

## 数据库索引

Review 模型需要的索引：
```typescript
- shop: 1, createdAt: -1  // 查询某店铺的笔记列表
- user: 1, createdAt: -1  // 查询某用户的笔记列表
- status: 1               // 按状态过滤
- likeCount: -1           // 按点赞数排序
```

## 迁移注意事项

如果已有数据，需要迁移脚本：
1. 为现有 Review 记录补充快照字段（从关联的 Shop 和 User 获取）
2. 确保所有 Review 记录都有 `status` 字段（默认 'published'）
3. 确保所有 Review 记录都有 `likeCount` 字段（默认 0）

## 总结

这次调整的核心思想是：
- **规范化 + 反规范化结合**：保留关联关系用于聚合查询，同时冗余快照数据用于列表展示
- **性能优先**：避免 N+1 查询，提升列表查询性能
- **历史一致性**：快照数据保证历史记录的准确性
- **实时统计**：标签统计通过聚合查询实时计算，保证数据准确性
