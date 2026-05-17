/**
 * 404 路由未找到中间件
 *
 * 处理所有未匹配到的路由请求
 * 返回标准化的 404 错误响应
 */

import { Request, Response, NextFunction } from 'express';
import { ResponseUtil } from '../utils/response';
import { ERROR_CODES, ERROR_MESSAGES } from '../constants/errorCodes';
import { HTTP_STATUS } from '../constants/httpStatus';

export const notFound = (req: Request, res: Response, _next: NextFunction) => {
  res.status(HTTP_STATUS.NOT_FOUND).json(
    ResponseUtil.error(
      ERROR_CODES.RESOURCE_NOT_FOUND,
      ERROR_MESSAGES[ERROR_CODES.RESOURCE_NOT_FOUND],
      `路由 ${req.method} ${req.path} 不存在`
    )
  );
};
