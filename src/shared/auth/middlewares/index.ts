/**
 * 认证授权中间件导出
 *
 * 统一导出认证和授权相关的中间件函数
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

export {
  authenticate,
  optionalAuthenticate,
  requireAuth,
} from './authenticate';

export {
  requireRole,
  requireProjectRole,
  requireSuperAdmin,
  requireAdmin,
  requireEitherRole,
} from './authorize';
