/**
 * 探店笔记相关类型定义和验证 Schema
 *
 * 包含探店笔记的数据结构、查询参数、创建/更新 DTO 等
 */

import { z } from 'zod';
import { LocationSchema, PaginationQuerySchema } from './common.types';
import type { ILocation, IPaginationQuery, RecordStatus } from './common.types';

/**
 * 探店标签
 */
export interface IExploreTag {
  name: string;
  count: number;
}

/**
 * 探店笔记接口
 */
export interface IExploreRecord {
  _id: string;
  // 关联（用于查询和聚合）
  shop: string;
  user: string;
  // 快照（冗余，用于列表展示，避免 JOIN）
  restaurantName: string;
  restaurantAddress: string;
  userName: string;
  userAvatar: string;
  // 探店内容
  foodName?: string;
  rating: number;
  images: string[];
  tags: string[];
  content?: string;
  price?: number;
  location?: ILocation;
  // 统计
  likeCount: number;
  // 时间和状态
  visitDate?: Date;
  status: RecordStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 探店笔记详情（包含用户交互状态）
 */
export interface IExploreRecordDetail extends IExploreRecord {
  isLiked: boolean;
}

/**
 * 创建探店笔记 DTO
 */
export interface ICreateExploreRecordDto {
  shop: string;
  foodName?: string;
  rating: number;
  images: string[];
  tags: string[];
  content?: string;
  price?: number;
  location?: ILocation;
  visitDate?: Date;
}

/**
 * 创建探店笔记 Zod Schema
 */
export const CreateExploreRecordSchema = z.object({
  shop: z.string().min(1),
  foodName: z.string().max(100).optional(),
  rating: z.number().min(1).max(5),
  images: z.array(z.string().url()).min(1).max(9),
  tags: z.array(z.string().max(20)).max(10),
  content: z.string().max(1000).optional(),
  price: z.number().min(0).optional(),
  location: LocationSchema.optional(),
  visitDate: z.coerce.date().optional()
});

/**
 * 更新探店笔记 DTO
 */
export interface IUpdateExploreRecordDto {
  foodName?: string;
  rating?: number;
  images?: string[];
  tags?: string[];
  content?: string;
  price?: number;
  location?: ILocation;
  visitDate?: Date;
  status?: RecordStatus;
}

/**
 * 更新探店笔记 Zod Schema
 */
export const UpdateExploreRecordSchema = z.object({
  foodName: z.string().max(100).optional(),
  rating: z.number().min(1).max(5).optional(),
  images: z.array(z.string().url()).min(1).max(9).optional(),
  tags: z.array(z.string().max(20)).max(10).optional(),
  content: z.string().max(1000).optional(),
  price: z.number().min(0).optional(),
  location: LocationSchema.optional(),
  visitDate: z.coerce.date().optional(),
  status: z.enum(['published', 'draft', 'deleted']).optional()
});

/**
 * 探店笔记列表查询参数
 */
export interface IExploreRecordListQuery extends IPaginationQuery {
  shopId?: string;
  userId?: string;
  tag?: string;
  minRating?: number;
  sortBy?: 'latest' | 'popular';
}

/**
 * 探店笔记列表查询 Zod Schema
 */
export const ExploreRecordListQuerySchema = PaginationQuerySchema.extend({
  shopId: z.string().optional(),
  userId: z.string().optional(),
  tag: z.string().max(20).optional(),
  minRating: z.coerce.number().min(1).max(5).optional(),
  sortBy: z.enum(['latest', 'popular']).default('latest')
});
