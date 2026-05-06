/**
 * API 响应类型定义
 *
 * 定义统一的 API 响应格式，包括标准响应、分页响应和错误响应
 */

/**
 * 标准 API 响应格式
 */
export interface ApiResponse<T = any> {
  /** 响应状态码 */
  code: number;
  /** 响应消息 */
  message: string;
  /** 响应数据 */
  data?: T;
  /** 响应时间戳 */
  timestamp: number;
}

/**
 * 分页信息
 */
export interface Pagination {
  /** 当前页码 */
  page: number;
  /** 每页数量 */
  pageSize: number;
  /** 总记录数 */
  total: number;
  /** 总页数 */
  totalPages: number;
}

/**
 * 分页响应格式
 */
export interface PaginatedResponse<T = any> {
  /** 响应状态码 */
  code: number;
  /** 响应消息 */
  message: string;
  /** 分页数据 */
  data: {
    /** 数据列表 */
    list: T[];
    /** 分页信息 */
    pagination: Pagination;
  };
  /** 响应时间戳 */
  timestamp: number;
}

/**
 * 错误响应格式
 */
export interface ErrorResponse {
  /** 错误状态码 */
  code: number;
  /** 错误消息 */
  message: string;
  /** 错误类型 */
  error?: string;
  /** 错误详情 */
  details?: any;
  /** 响应时间戳 */
  timestamp: number;
}
