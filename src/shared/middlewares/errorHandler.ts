/**
 * 错误处理中间件
 *
 * 统一处理应用中的所有错误
 * 包括业务错误、Mongoose 验证错误、类型转换错误等
 * 自动记录错误日志并返回标准化的错误响应
 */

import { Request, Response, NextFunction } from 'express';
import { BusinessError } from '../errors/BusinessError';
import { ResponseUtil } from '../utils/response';
import { ERROR_CODES, ERROR_MESSAGES } from '../constants/errorCodes';
import { HTTP_STATUS } from '../constants/httpStatus';
import logger from '../utils/logger';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  // 记录错误日志
  logger.error('Error occurred', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  // 业务错误
  if (err instanceof BusinessError) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      ResponseUtil.error(err.code, err.message, err.details)
    );
  }

  // Mongoose 验证错误
  if (err.name === 'ValidationError') {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      ResponseUtil.error(
        ERROR_CODES.VALIDATION_ERROR,
        ERROR_MESSAGES[ERROR_CODES.VALIDATION_ERROR],
        err.message
      )
    );
  }

  // Mongoose CastError (无效的 ObjectId)
  if (err.name === 'CastError') {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(
      ResponseUtil.error(
        ERROR_CODES.INVALID_PARAMETER,
        ERROR_MESSAGES[ERROR_CODES.INVALID_PARAMETER],
        err.message
      )
    );
  }

  // 未知错误
  return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(
    ResponseUtil.error(
      ERROR_CODES.UNKNOWN_ERROR,
      ERROR_MESSAGES[ERROR_CODES.UNKNOWN_ERROR]
    )
  );
};
