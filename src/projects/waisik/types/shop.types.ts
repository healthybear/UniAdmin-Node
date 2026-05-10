/**
 * 店铺相关类型定义和验证 Schema
 *
 * 包含店铺的数据结构、查询参数、创建/更新 DTO 等
 */

import { z } from 'zod';
import { LocationSchema, PaginationQuerySchema, SortBySchema } from './common.types';
import type { ILocation, IPaginationQuery, SortBy, EntityStatus } from './common.types';

/**
 * 店铺标签
 */
export interface IShopTag {
  name: string;
  count: number;
}

/**
 * 店铺接口
 */
export interface IShop {
  _id: string;
  name: string;
  address: string;
  location: ILocation;
  category: string;
  images: string[];
  description?: string;
  phone?: string;
  businessHours?: string;
  averagePrice?: number;
  rating: number;
  reviewCount: number;
  favoriteCount: number;
  likeCount: number;
  status: EntityStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 店铺详情（包含标签统计和用户交互状态）
 */
export interface IShopDetail extends IShop {
  tags: IShopTag[];
  isFavorited: boolean;
  isLiked: boolean;
}

/**
 * 创建店铺 DTO
 */
export interface ICreateShopDto {
  name: string;
  address: string;
  location: ILocation;
  category: string;
  images: string[];
  description?: string;
  phone?: string;
  businessHours?: string;
  averagePrice?: number;
}

/**
 * 创建店铺 Zod Schema
 */
export const CreateShopSchema = z.object({
  name: z.string().min(1).max(100),
  address: z.string().min(1).max(200),
  location: LocationSchema,
  category: z.string().min(1),
  images: z.array(z.string().url()).min(1).max(9),
  description: z.string().max(500).optional(),
  phone: z.string().regex(/^1[3-9]\d{9}$/).optional(),
  businessHours: z.string().max(100).optional(),
  averagePrice: z.number().int().min(0).optional()
});

/**
 * 更新店铺 DTO
 */
export interface IUpdateShopDto {
  name?: string;
  address?: string;
  location?: ILocation;
  category?: string;
  images?: string[];
  description?: string;
  phone?: string;
  businessHours?: string;
  averagePrice?: number;
  status?: EntityStatus;
}

/**
 * 更新店铺 Zod Schema
 */
export const UpdateShopSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  address: z.string().min(1).max(200).optional(),
  location: LocationSchema.optional(),
  category: z.string().min(1).optional(),
  images: z.array(z.string().url()).min(1).max(9).optional(),
  description: z.string().max(500).optional(),
  phone: z.string().regex(/^1[3-9]\d{9}$/).optional(),
  businessHours: z.string().max(100).optional(),
  averagePrice: z.number().int().min(0).optional(),
  status: z.enum(['active', 'inactive', 'deleted']).optional()
});

/**
 * 店铺列表查询参数
 */
export interface IShopListQuery extends IPaginationQuery {
  categoryId?: string;
  keyword?: string;
  lat?: number;
  lng?: number;
  radius?: number;
  sortBy?: SortBy;
}

/**
 * 店铺列表查询 Zod Schema
 */
export const ShopListQuerySchema = PaginationQuerySchema.extend({
  categoryId: z.string().optional(),
  keyword: z.string().max(50).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().int().min(100).max(50000).optional(),
  sortBy: SortBySchema.optional()
});
