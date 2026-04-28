import { Response } from 'express';
import { ApiResponse, PaginatedResponse, ErrorResponse, Pagination } from '../types/response';
import { ERROR_CODES } from '../constants/errorCodes';

/**
 * 发送成功响应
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

// 保留原有的工具类以兼容
export class ResponseUtil {
  static success<T>(data: T, message: string = '成功'): ApiResponse<T> {
    return {
      code: ERROR_CODES.SUCCESS,
      message,
      data,
      timestamp: Date.now(),
    };
  }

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

  static error(code: number, message: string, details?: any): ErrorResponse {
    return {
      code,
      message,
      details,
      timestamp: Date.now(),
    };
  }
}
