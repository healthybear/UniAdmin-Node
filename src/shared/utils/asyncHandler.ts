/**
 * 异步处理器工具
 *
 * 提供异步路由处理器的包装函数，自动捕获异步错误
 */

import { Request, Response, NextFunction, RequestHandler } from 'express';

/**
 * 异步路由处理器包装函数
 * 自动捕获异步函数中的错误并传递给错误处理中间件
 *
 * @param fn - 异步路由处理函数
 * @returns 包装后的路由处理函数
 */
export const asyncHandler = (fn: RequestHandler): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
