/**
 * 认证中间件
 *
 * 提供 JWT Token 验证和用户身份认证功能
 * 支持必需认证和可选认证两种模式
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import type { Request, Response, NextFunction } from 'express';
import { jwtService } from '../services/jwt.service';
import { logger } from '../../utils/logger';
import { HTTP_STATUS } from '../../constants/httpStatus';
import { AUTH_ERROR_CODES } from '../../constants/errorCodes';

/**
 * 从请求头中提取 token
 */
function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return null;
  }

  // 支持 "Bearer <token>" 格式
  const parts = authHeader.split(' ');
  if (parts.length === 2 && parts[0] === 'Bearer') {
    return parts[1];
  }

  // 直接是 token
  return authHeader;
}

/**
 * 认证中间件 - 验证 token 并提取用户信息
 * 如果 token 无效或过期，返回 401 错误
 */
export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = extractToken(req);

  if (!token) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      code: AUTH_ERROR_CODES.UNAUTHORIZED.code,
      message: AUTH_ERROR_CODES.UNAUTHORIZED.message,
    });
    return;
  }

  const payload = jwtService.verifyAccessToken(token);

  if (!payload) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      code: AUTH_ERROR_CODES.ACCESS_TOKEN_INVALID.code,
      message: AUTH_ERROR_CODES.ACCESS_TOKEN_INVALID.message,
    });
    return;
  }

  req.user = payload;
  next();
}

/**
 * 可选认证中间件 - 如果有 token 则验证，没有则继续
 * 用于某些接口既支持登录用户也支持匿名用户的场景
 */
export function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const token = extractToken(req);

  if (!token) {
    // 没有 token，继续执行（匿名访问）
    next();
    return;
  }

  try {
    const payload = jwtService.verifyAccessToken(token);
    if (payload) {
      req.user = payload;
    }
    next();
  } catch (error) {
    // token 无效，但不阻止请求（降级为匿名访问）
    logger.warn('Optional authentication failed, continue as anonymous');
    next();
  }
}

/**
 * 要求已认证 - 必须登录才能访问
 * 这是 authenticate 的别名，语义更清晰
 */
export const requireAuth = authenticate;
