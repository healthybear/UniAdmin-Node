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
