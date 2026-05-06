/**
 * 响应工具
 *
 * 提供统一的 API 响应格式化函数
 * 包括成功响应、错误响应和分页响应的构建
 */

import { Response } from 'express';
import { ApiResponse, PaginatedResponse, ErrorResponse, Pagination } from '../types/response';
import { ERROR_CODES } from '../constants/errorCodes';

/**
 * 发送成功响应
 *
 * @param res - Express 响应对象
 * @param data - 响应数据
 * @param message - 响应消息
 * @param statusCode - HTTP 状态码
 * @param pagination - 分页信息（可选）
 */
export function successResponse<T>(
  res: Response,
  data: T,
  message: string = '成功',
  statusCode: number = 200,
  pagination?: Pagination
): void {
  const response: ApiResponse<T> = {
    code: ERROR_CODES.SUCCESS,
    message,
    data,
    timestamp: Date.now(),
  };

  if (pagination) {
    (response as any).pagination = pagination;
  }

  res.status(statusCode).json(response);
}

/**
 * 发送错误响应
 *
 * @param res - Express 响应对象
 * @param code - 错误代码
 * @param message - 错误消息
 * @param statusCode - HTTP 状态码
 * @param details - 错误详情（可选）
 */
export function errorResponse(
  res: Response,
  code: number,
  message: string,
  statusCode: number = 400,
  details?: any
): void {
  const response: ErrorResponse = {
    code,
    message,
    details,
    timestamp: Date.now(),
  };

  res.status(statusCode).json(response);
}

/**
 * 响应工具类
 * 提供静态方法构建响应对象（兼容旧代码）
 */
export class ResponseUtil {
  /**
   * 构建成功响应对象
   *
   * @param data - 响应数据
   * @param message - 响应消息
   * @returns 成功响应对象
   */
  static success<T>(data: T, message: string = '成功'): ApiResponse<T> {
    return {
      code: ERROR_CODES.SUCCESS,
      message,
      data,
      timestamp: Date.now(),
    };
  }

  /**
   * 构建分页响应对象
   *
   * @param list - 数据列表
   * @param page - 当前页码
   * @param pageSize - 每页数量
   * @param total - 总记录数
   * @param message - 响应消息
   * @returns 分页响应对象
   */
  static paginated<T>(
    list: T[],
    page: number,
    pageSize: number,
    total: number,
    message: string = '成功'
  ): PaginatedResponse<T> {
    return {
      code: ERROR_CODES.SUCCESS,
      message,
      data: {
        list,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      },
      timestamp: Date.now(),
    };
  }

  /**
   * 构建错误响应对象
   *
   * @param code - 错误代码
   * @param message - 错误消息
   * @param details - 错误详情（可选）
   * @returns 错误响应对象
   */
  static error(code: number, message: string, details?: any): ErrorResponse {
    return {
      code,
      message,
      details,
      timestamp: Date.now(),
    };
  }
}
