/**
 * 店铺数据模型
 *
 * 定义店铺的 Mongoose Schema 和模型
 * 支持地理位置查询、分类筛选、统计信息等功能
 */

import { Schema, Document, Model, Connection } from 'mongoose';
import type { EntityStatus } from '../types/common.types';

/**
 * GeoJSON Point 类型
 */
export interface IGeoJSONPoint {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

/**
 * 店铺文档接口
 */
export interface IShopDocument extends Document {
  name: string;
  address: string;
  location: IGeoJSONPoint;
  category: Schema.Types.ObjectId;
  images: string[];
  description?: string;
  phone?: string;
  businessHours?: string;
  averagePrice?: number;
  rating: number;
  reviewCount: number;
  favoriteCount: number;
  likeCount: number;
  viewCount: number;
  status: EntityStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 店铺模型接口
 */
export interface IShopModel extends Model<IShopDocument> {
  findNearby(lat: number, lng: number, radius: number, limit?: number): Promise<IShopDocument[]>;
}

/**
 * 店铺 Schema
 */
const shopSchema = new Schema<IShopDocument>(
  {
    // 店铺名称
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    // 地址
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    // 地理位置（GeoJSON 格式，用于地理位置查询）
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (v: number[]) => v.length === 2,
          message: 'coordinates 必须包含经度和纬度两个值',
        },
      },
    },

    // 分类（关联 Category）
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },

    // 图片列表
    images: {
      type: [String],
      required: true,
      validate: {
        validator: (v: string[]) => v.length >= 1 && v.length <= 9,
        message: '图片数量必须在 1-9 张之间',
      },
    },

    // 描述
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    // 联系电话
    phone: {
      type: String,
      trim: true,
      match: /^1[3-9]\d{9}$/,
    },

    // 营业时间
    businessHours: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    // 人均消费
    averagePrice: {
      type: Number,
      min: 0,
    },

    // 平均评分（1-5 分）
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    // 笔记数量
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 收藏数量
    favoriteCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 点赞数量
    likeCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 浏览量
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 状态
    status: {
      type: String,
      enum: ['active', 'inactive', 'deleted'],
      default: 'active',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============ 索引 ============

// 地理位置索引（2dsphere）
shopSchema.index({ location: '2dsphere' });

// 分类 + 状态 + 创建时间复合索引
shopSchema.index({ category: 1, status: 1, createdAt: -1 });

// 评分索引
shopSchema.index({ rating: -1 });

// 热度索引（收藏数 + 点赞数）
shopSchema.index({ favoriteCount: -1, likeCount: -1 });

// 状态索引
shopSchema.index({ status: 1 });

// 文本搜索索引（店铺名称、地址、描述）
shopSchema.index({ name: 'text', address: 'text', description: 'text' });

// ============ 虚拟字段 ============

/**
 * 虚拟字段：latitude（从 GeoJSON 提取）
 */
shopSchema.virtual('latitude').get(function (this: IShopDocument) {
  return this.location?.coordinates?.[1];
});

/**
 * 虚拟字段：longitude（从 GeoJSON 提取）
 */
shopSchema.virtual('longitude').get(function (this: IShopDocument) {
  return this.location?.coordinates?.[0];
});

// ============ 中间件 ============

/**
 * 保存前中间件：确保 location 格式正确
 */
shopSchema.pre('save', function (this: IShopDocument) {
  if (this.isModified('location') && this.location) {
    // 确保 type 为 Point
    if (!this.location.type) {
      this.location.type = 'Point';
    }
  }
});

// ============ 静态方法 ============

/**
 * 查找附近的店铺
 * @param lat - 纬度
 * @param lng - 经度
 * @param radius - 搜索半径（米）
 * @param limit - 返回数量限制
 */
shopSchema.statics.findNearby = function (
  lat: number,
  lng: number,
  radius: number,
  limit: number = 20
) {
  return this.find({
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat],
        },
        $maxDistance: radius,
      },
    },
    status: 'active',
  }).limit(limit);
};

/**
 * 创建店铺模型工厂函数
 * @param connection - 数据库连接
 * @returns Shop 模型
 */
export function createShopModel(connection: Connection): IShopModel {
  return connection.model<IShopDocument, IShopModel>('Shop', shopSchema);
}

/**
 * 获取店铺模型
 * @param connection - 数据库连接
 * @returns Shop 模型
 */
export function getShopModel(connection: Connection): IShopModel {
  if (connection.models.Shop) {
    return connection.models.Shop as IShopModel;
  }
  return createShopModel(connection);
}
