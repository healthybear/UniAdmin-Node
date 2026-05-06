/**
 * 通用类型定义
 *
 * 提供项目中常用的工具类型和分页相关的类型定义
 */

/**
 * 可空类型
 * 表示值可以是指定类型或 null
 */
export type Nullable<T> = T | null;

/**
 * 可选类型
 * 表示值可以是指定类型或 undefined
 */
export type Optional<T> = T | undefined;

/**
 * 分页查询参数
 */
export interface PaginationParams {
  /** 页码，从 1 开始 */
  page?: number;
  /** 每页数量 */
  pageSize?: number;
}

/**
 * 分页元数据
 * 包含分页查询的统计信息
 */
export interface PaginationMeta {
  /** 当前页码 */
  page: number;
  /** 每页数量 */
  pageSize: number;
  /** 总记录数 */
  total: number;
  /** 总页数 */
  totalPages: number;
}
