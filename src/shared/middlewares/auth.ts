/**
 * 认证中间件
 *
 * 提供 JWT 认证和权限验证功能
 * 包括 token 验证、用户信息提取、角色权限检查、项目权限检查、设备信息提取等
 */

import { Request, Response, NextFunction } from 'express';
import { jwtService } from '../auth/services/jwt.service';
import { BusinessError } from '../errors/BusinessError';
import { ERROR_CODES } from '../constants/errorCodes';
import { GlobalRole } from '../types/auth.types';
import { logger } from '../utils/logger';
import { AccessTokenPayload } from '../auth/types/token.types';

/**
 * 扩展 Express Request 类型，添加用户信息
 */
declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
      deviceInfo?: {
        deviceId: string;
        deviceType: string;
        userAgent: string;
        ip: string;
      };
    }
  }
}

/**
 * JWT 认证中间件
 */
export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BusinessError({
        code: ERROR_CODES.AUTH_TOKEN_MISSING,
        message: '缺少认证令牌',
      });
    }

    const token = authHeader.substring(7);

    // 验证 token
    const payload = jwtService.verifyAccessToken(token);

    if (!payload) {
      throw new BusinessError({
        code: ERROR_CODES.AUTH_TOKEN_INVALID,
        message: '无效的认证令牌',
      });
    }

    // 将用户信息附加到请求对象
    req.user = payload;

    next();
  } catch (error) {
    if (error instanceof BusinessError) {
      next(error);
    } else {
      logger.error('Authentication error:', error);
      next(
        new BusinessError({
          code: ERROR_CODES.AUTH_TOKEN_INVALID,
          message: '认证失败',
        })
      );
    }
  }
};

/**
 * 角色权限检查中间件
 */
export const requireRole = (...roles: GlobalRole[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(
        new BusinessError({
          code: ERROR_CODES.AUTH_UNAUTHORIZED,
          message: '未认证',
        })
      );
    }

    if (!roles.includes(req.user.globalRole as GlobalRole)) {
      return next(
        new BusinessError({
          code: ERROR_CODES.AUTH_FORBIDDEN,
          message: '权限不足，需要以下角色之一：' + roles.join(', '),
        })
      );
    }

    next();
  };
};

/**
 * 项目权限检查中间件
 */
export const requireProject = (projectName: string) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(
        new BusinessError({
          code: ERROR_CODES.AUTH_UNAUTHORIZED,
          message: '未认证',
        })
      );
    }

    const userProjectRole = req.user.projectRoles?.[projectName];
    if (!userProjectRole) {
      return next(
        new BusinessError({
          code: ERROR_CODES.AUTH_FORBIDDEN,
          message: `无权访问项目 ${projectName}`,
        })
      );
    }

    next();
  };
};

/**
 * 设备信息提取中间件
 */
export const extractDeviceInfo = (req: Request, _res: Response, next: NextFunction) => {
  try {
    const deviceId = (req.headers['x-device-id'] as string) || 'unknown';
    const deviceType = (req.headers['x-device-type'] as string) || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';

    req.deviceInfo = {
      deviceId,
      deviceType,
      userAgent,
      ip,
    };

    next();
  } catch (error) {
    logger.error('Error extracting device info:', error);
    next();
  }
};
