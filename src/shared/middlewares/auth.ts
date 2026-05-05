import { Request, Response, NextFunction } from 'express';
import { jwtService } from '../auth/services/jwt.service';
import { BusinessError } from '../errors/BusinessError';
import { ERROR_CODES } from '../constants/errorCodes';
import { GlobalRole } from '../types/auth.types';
import { logger } from '../utils/logger';

/**
 * 扩展 Express Request 类型，添加用户信息
 */
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        projectName: string;
        role: GlobalRole;
      };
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
 * 从请求路径中提取项目名称
 */
const extractProjectFromPath = (path: string): string | undefined => {
  // 匹配 /api/{projectName}/... 格式
  const match = path.match(/^\/api\/([^\/]+)\//);
  if (match && match[1] !== 'auth' && match[1] !== 'health') {
    return match[1];
  }
  return undefined;
};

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
    const payload = await jwtService.verifyAccessToken(token);

    if (!payload) {
      throw new BusinessError({
        code: ERROR_CODES.AUTH_TOKEN_INVALID,
        message: '无效的认证令牌',
      });
    }

    // 从请求路径提取项目名称
    const projectName = extractProjectFromPath(req.path);

    // 确定用户角色：优先使用项目角色，否则使用全局角色
    let role: GlobalRole;
    if (projectName && payload.projectRoles[projectName]) {
      role = payload.projectRoles[projectName] as GlobalRole;
    } else {
      role = payload.globalRole as GlobalRole;
    }

    // 将用户信息附加到请求对象
    req.user = {
      userId: payload.userId,
      projectName: projectName || '',
      role,
    };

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

    if (!roles.includes(req.user.role)) {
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

    if (req.user.projectName !== projectName) {
      return next(
        new BusinessError({
          code: ERROR_CODES.AUTH_FORBIDDEN,
          message: `无权访问项目 ${projectName}，当前项目：${req.user.projectName}`,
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
