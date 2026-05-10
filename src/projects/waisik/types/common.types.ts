/**
 * Waisik 项目通用类型定义
 *
 * 包含分页、地理位置、响应格式等通用类型
 */

import { z } from 'zod';

/**
 * 地理位置坐标
 */
export interface ILocation {
  latitude: number;
  longitude: number;
  address?: string;
}

/**
 * 地理位置 Zod Schema
 */
export const LocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().optional()
});

/**
 * 分页查询参数
 */
export interface IPaginationQuery {
  pageNum: number;
  pageSize: number;
}

/**
 * 分页查询 Zod Schema
 */
export const PaginationQuerySchema = z.object({
  pageNum: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20)
});

/**
 * 分页响应数据
 */
export interface IPaginationResponse<T> {
  list: T[];
  total: number;
  pageNum: number;
  pageSize: number;
  totalPages: number;
}

/**
 * 地理位置搜索参数
 */
export interface ILocationQuery {
  lat: number;
  lng: number;
  radius?: number; // 搜索半径（米），默认 5000
}

/**
 * 地理位置搜索 Zod Schema
 */
export const LocationQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().int().min(100).max(50000).default(5000)
});

/**
 * 排序方式
 */
export type SortBy = 'latest' | 'popular' | 'rating' | 'distance';

/**
 * 排序方式 Zod Schema
 */
export const SortBySchema = z.enum(['latest', 'popular', 'rating', 'distance']).default('latest');

/**
 * 实体状态
 */
export type EntityStatus = 'active' | 'inactive' | 'deleted';

/**
 * 探店笔记状态
 */
export type RecordStatus = 'published' | 'draft' | 'deleted';
