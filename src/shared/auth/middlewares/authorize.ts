/**
 * 授权中间件
 *
 * 提供基于角色的访问控制（RBAC）中间件
 * 支持全局角色和项目级角色的权限验证
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import type { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '../../constants/httpStatus';
import { AUTH_ERROR_CODES } from '../../constants/errorCodes';

/**
 * 全局角色验证中间件工厂函数
 * @param roles 允许的角色列表
 * @param requireAll 是否需要满足所有角色（默认 false）
 */
export function requireRole(
  roles: string | string[],
  requireAll: boolean = false
) {
  const roleArray = Array.isArray(roles) ? roles : [roles];

  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        code: AUTH_ERROR_CODES.UNAUTHORIZED.code,
        message: AUTH_ERROR_CODES.UNAUTHORIZED.message,
      });
      return;
    }

    const userRole = req.user.globalRole;

    // 检查角色
    const hasRole = requireAll
      ? roleArray.every((role) => userRole === role)
      : roleArray.includes(userRole);

    if (!hasRole) {
      res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        code: AUTH_ERROR_CODES.INSUFFICIENT_ROLE.code,
        message: AUTH_ERROR_CODES.INSUFFICIENT_ROLE.message,
      });
      return;
    }

    next();
  };
}

/**
 * 项目级角色验证中间件工厂函数
 * @param projectIdGetter 获取 projectId 的函数（从 req.params, req.query 或 req.body）
 * @param roles 允许的角色列表
 * @param requireAll 是否需要满足所有角色（默认 false）
 */
export function requireProjectRole(
  projectIdGetter: (req: Request) => string,
  roles: string | string[],
  requireAll: boolean = false
) {
  const roleArray = Array.isArray(roles) ? roles : [roles];

  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        code: AUTH_ERROR_CODES.UNAUTHORIZED.code,
        message: AUTH_ERROR_CODES.UNAUTHORIZED.message,
      });
      return;
    }

    // 获取 projectId
    const projectId = projectIdGetter(req);
    if (!projectId) {
      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        code: 400,
        message: '缺少项目 ID',
      });
      return;
    }

    // 获取用户在该项目的角色
    const userProjectRole = req.user.projectRoles?.[projectId];

    if (!userProjectRole) {
      res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        code: AUTH_ERROR_CODES.INSUFFICIENT_PROJECT_ROLE.code,
        message: AUTH_ERROR_CODES.INSUFFICIENT_PROJECT_ROLE.message,
      });
      return;
    }

    // 检查角色
    const hasRole = requireAll
      ? roleArray.every((role) => userProjectRole === role)
      : roleArray.includes(userProjectRole);

    if (!hasRole) {
      res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        code: AUTH_ERROR_CODES.INSUFFICIENT_PROJECT_ROLE.code,
        message: AUTH_ERROR_CODES.INSUFFICIENT_PROJECT_ROLE.message,
      });
      return;
    }

    next();
  };
}

/**
 * 超级管理员验证 - 只允许 super_admin 访问
 */
export const requireSuperAdmin = requireRole('super_admin');

/**
 * 管理员验证 - 允许 admin 和 super_admin 访问
 */
export const requireAdmin = requireRole(['admin', 'super_admin']);

/**
 * 组合权限验证 - 满足全局角色或项目角色任一即可
 * @param globalRoles 全局角色列表
 * @param projectIdGetter 获取 projectId 的函数
 * @param projectRoles 项目角色列表
 */
export function requireEitherRole(
  globalRoles: string[],
  projectIdGetter: (req: Request) => string,
  projectRoles: string[]
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        code: AUTH_ERROR_CODES.UNAUTHORIZED.code,
        message: AUTH_ERROR_CODES.UNAUTHORIZED.message,
      });
      return;
    }

    // 检查全局角色
    const hasGlobalRole = globalRoles.includes(req.user.globalRole);
    if (hasGlobalRole) {
      next();
      return;
    }

    // 检查项目角色
    const projectId = projectIdGetter(req);
    if (projectId) {
      const userProjectRole = req.user.projectRoles?.[projectId];
      if (userProjectRole && projectRoles.includes(userProjectRole)) {
        next();
        return;
      }
    }

    // 都不满足
    res.status(HTTP_STATUS.FORBIDDEN).json({
      success: false,
      code: AUTH_ERROR_CODES.FORBIDDEN.code,
      message: AUTH_ERROR_CODES.FORBIDDEN.message,
    });
  };
}
