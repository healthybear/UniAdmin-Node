# 认证中间件规范

## 概述
实现认证和授权中间件，用于保护需要登录的路由和需要特定权限的路由。

## 能力定义

### 核心功能
- 验证 Access Token
- 提取用户信息到 req.user
- 可选认证（允许匿名访问）
- 全局角色验证
- 项目级角色验证
- 组合权限验证

## 技术规范

### 类型定义

```typescript
// src/shared/auth/types/middleware.types.ts
import type { Request, Response, NextFunction } from 'express';
import type { AccessTokenPayload } from './token.types';

// 扩展 Express Request 类型
declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}

export type AuthMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => void | Promise<void>;

export interface RoleCheckOptions {
  roles: string[];
  requireAll?: boolean;  // 是否需要满足所有角色（默认 false，满足任一即可）
}

export interface ProjectRoleCheckOptions {
  projectId: string;
  roles: string[];
  requireAll?: boolean;
}
```

### 中间件实现

```typescript
// src/shared/auth/middlewares/authenticate.ts
import type { Request, Response, NextFunction } from 'express';
import jwtService from '../services/jwt.service';
import { logger } from '@/shared/utils/logger';
import { errorResponse } from '@/shared/utils/response';
import { HTTP_STATUS } from '@/shared/constants/httpStatus';
import { ERROR_CODES } from '@/shared/constants/errorCodes';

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
    res.status(HTTP_STATUS.UNAUTHORIZED).json(
      errorResponse(
        ERROR_CODES.UNAUTHORIZED,
        '未提供认证令牌'
      )
    );
    return;
  }

  try {
    const payload = jwtService.verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'ACCESS_TOKEN_EXPIRED') {
        res.status(HTTP_STATUS.UNAUTHORIZED).json(
          errorResponse(
            ERROR_CODES.TOKEN_EXPIRED,
            '令牌已过期，请刷新'
          )
        );
        return;
      }
      
      if (error.message === 'ACCESS_TOKEN_INVALID') {
        res.status(HTTP_STATUS.UNAUTHORIZED).json(
          errorResponse(
            ERROR_CODES.TOKEN_INVALID,
            '令牌无效'
          )
        );
        return;
      }
    }

    logger.error('Token verification error:', error);
    res.status(HTTP_STATUS.UNAUTHORIZED).json(
      errorResponse(
        ERROR_CODES.UNAUTHORIZED,
        '认证失败'
      )
    );
  }
}

/**
 * 可选认证中间件 - 如果有 token 则验证，没有则继续
 * 用于某些接口既支持登录用户也支持匿名用户的场景
 */
export function optionalAuthenticate(
  req: Request,
  res: Response,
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
    req.user = payload;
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
```

```typescript
// src/shared/auth/middlewares/authorize.ts
import type { Request, Response, NextFunction } from 'express';
import { errorResponse } from '@/shared/utils/response';
import { HTTP_STATUS } from '@/shared/constants/httpStatus';
import { ERROR_CODES } from '@/shared/constants/errorCodes';
import type { RoleCheckOptions, ProjectRoleCheckOptions } from '../types/middleware.types';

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
      res.status(HTTP_STATUS.UNAUTHORIZED).json(
        errorResponse(
          ERROR_CODES.UNAUTHORIZED,
          '未认证'
        )
      );
      return;
    }

    const userRole = req.user.globalRole;

    // 检查角色
    const hasRole = requireAll
      ? roleArray.every(role => userRole === role)
      : roleArray.includes(userRole);

    if (!hasRole) {
      res.status(HTTP_STATUS.FORBIDDEN).json(
        errorResponse(
          ERROR_CODES.FORBIDDEN,
          '权限不足'
        )
      );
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
      res.status(HTTP_STATUS.UNAUTHORIZED).json(
        errorResponse(
          ERROR_CODES.UNAUTHORIZED,
          '未认证'
        )
      );
      return;
    }

    // 获取 projectId
    const projectId = projectIdGetter(req);
    if (!projectId) {
      res.status(HTTP_STATUS.BAD_REQUEST).json(
        errorResponse(
          ERROR_CODES.VALIDATION_ERROR,
          '缺少项目 ID'
        )
      );
      return;
    }

    // 获取用户在该项目的角色
    const userProjectRole = req.user.projectRoles[projectId];

    if (!userProjectRole) {
      res.status(HTTP_STATUS.FORBIDDEN).json(
        errorResponse(
          ERROR_CODES.FORBIDDEN,
          '无权访问该项目'
        )
      );
      return;
    }

    // 检查角色
    const hasRole = requireAll
      ? roleArray.every(role => userProjectRole === role)
      : roleArray.includes(userProjectRole);

    if (!hasRole) {
      res.status(HTTP_STATUS.FORBIDDEN).json(
        errorResponse(
          ERROR_CODES.FORBIDDEN,
          '项目权限不足'
        )
      );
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
      res.status(HTTP_STATUS.UNAUTHORIZED).json(
        errorResponse(
          ERROR_CODES.UNAUTHORIZED,
          '未认证'
        )
      );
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
      const userProjectRole = req.user.projectRoles[projectId];
      if (userProjectRole && projectRoles.includes(userProjectRole)) {
        next();
        return;
      }
    }

    // 都不满足
    res.status(HTTP_STATUS.FORBIDDEN).json(
      errorResponse(
        ERROR_CODES.FORBIDDEN,
        '权限不足'
      )
    );
  };
}
```

### 使用示例

#### 1. 基础认证
```typescript
import { Router } from 'express';
import { authenticate, requireAuth } from '@/shared/auth/middlewares/authenticate';

const router = Router();

// 方式 1：使用 authenticate
router.get('/profile', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// 方式 2：使用 requireAuth（语义更清晰）
router.get('/settings', requireAuth, (req, res) => {
  res.json({ userId: req.user.userId });
});
```

#### 2. 可选认证
```typescript
import { optionalAuthenticate } from '@/shared/auth/middlewares/authenticate';

// 文章列表：登录用户可以看到更多信息，未登录用户也能访问
router.get('/articles', optionalAuthenticate, (req, res) => {
  const isAuthenticated = !!req.user;
  
  if (isAuthenticated) {
    // 返回包含用户个性化信息的文章列表
  } else {
    // 返回公开的文章列表
  }
});
```

#### 3. 全局角色验证
```typescript
import { requireRole, requireAdmin, requireSuperAdmin } from '@/shared/auth/middlewares/authorize';

// 只允许管理员访问
router.get('/admin/users', requireAuth, requireAdmin, (req, res) => {
  // 处理逻辑
});

// 只允许超级管理员访问
router.delete('/admin/system', requireAuth, requireSuperAdmin, (req, res) => {
  // 处理逻辑
});

// 自定义角色
router.get('/vip/content', requireAuth, requireRole('vip'), (req, res) => {
  // 处理逻辑
});

// 多个角色（满足任一即可）
router.get('/staff/dashboard', requireAuth, requireRole(['admin', 'staff']), (req, res) => {
  // 处理逻辑
});
```

#### 4. 项目级角色验证
```typescript
import { requireProjectRole } from '@/shared/auth/middlewares/authorize';

// 从 URL 参数获取 projectId
router.get(
  '/projects/:projectId/settings',
  requireAuth,
  requireProjectRole(
    req => req.params.projectId,
    ['owner', 'admin']
  ),
  (req, res) => {
    // 只有项目的 owner 或 admin 可以访问
  }
);

// 从查询参数获取 projectId
router.get(
  '/data',
  requireAuth,
  requireProjectRole(
    req => req.query.projectId as string,
    'member'
  ),
  (req, res) => {
    // 项目成员可以访问
  }
);

// 从请求体获取 projectId
router.post(
  '/actions',
  requireAuth,
  requireProjectRole(
    req => req.body.projectId,
    ['admin', 'editor']
  ),
  (req, res) => {
    // 项目管理员或编辑可以执行操作
  }
);
```

#### 5. 组合权限验证
```typescript
import { requireEitherRole } from '@/shared/auth/middlewares/authorize';

// 全局管理员或项目管理员都可以访问
router.delete(
  '/projects/:projectId/posts/:postId',
  requireAuth,
  requireEitherRole(
    ['admin', 'super_admin'],           // 全局角色
    req => req.params.projectId,        // projectId getter
    ['owner', 'admin']                  // 项目角色
  ),
  (req, res) => {
    // 处理删除逻辑
  }
);
```

#### 6. 完整的路由示例
```typescript
// src/projects/demo/routes/post.routes.ts
import { Router } from 'express';
import { requireAuth } from '@/shared/auth/middlewares/authenticate';
import { requireProjectRole, requireEitherRole } from '@/shared/auth/middlewares/authorize';
import * as postController from '../controllers/post.controller';

const router = Router();

// 公开接口 - 不需要认证
router.get('/posts', postController.list);
router.get('/posts/:id', postController.getById);

// 需要登录
router.post(
  '/posts',
  requireAuth,
  requireProjectRole(req => req.body.projectId, 'member'),
  postController.create
);

// 需要项目编辑权限
router.put(
  '/posts/:id',
  requireAuth,
  requireProjectRole(req => req.body.projectId, ['admin', 'editor']),
  postController.update
);

// 需要项目管理员权限或全局管理员权限
router.delete(
  '/posts/:id',
  requireAuth,
  requireEitherRole(
    ['admin', 'super_admin'],
    req => req.body.projectId,
    ['owner', 'admin']
  ),
  postController.remove
);

export default router;
```

### 错误码定义

```typescript
// src/shared/constants/errorCodes.ts
export const ERROR_CODES = {
  // ... 其他错误码
  
  // 认证授权错误码 (1000-1099)
  UNAUTHORIZED: 1001,
  TOKEN_EXPIRED: 1002,
  TOKEN_INVALID: 1003,
  FORBIDDEN: 1004
};
```

### 测试要点

1. **认证测试**
   - 无 token
   - 有效 token
   - 过期 token
   - 无效 token
   - 可选认证（有/无 token）

2. **全局角色测试**
   - 正确的角色
   - 错误的角色
   - 未认证
   - 多角色验证

3. **项目角色测试**
   - 有项目权限
   - 无项目权限
   - 项目不存在
   - 缺少 projectId

4. **组合权限测试**
   - 满足全局角色
   - 满足项目角色
   - 都不满足

## 文件清单

```
src/
└─ shared/
    └─ auth/
        ├─ types/
        │   └─ middleware.types.ts     # 中间件类型定义
        └─ middlewares/
            ├─ authenticate.ts         # 认证中间件
            └─ authorize.ts            # 授权中间件
```

## 验收标准

- [ ] authenticate 中间件实现完整
- [ ] optionalAuthenticate 中间件实现完整
- [ ] requireRole 中间件实现完整
- [ ] requireProjectRole 中间件实现完整
- [ ] requireEitherRole 中间件实现完整
- [ ] 提供便捷的 requireAdmin 和 requireSuperAdmin
- [ ] 支持从不同位置获取 projectId
- [ ] 添加完整的错误处理
- [ ] 添加完整的 TypeScript 类型定义
- [ ] 扩展 Express Request 类型
- [ ] 通过所有测试用例
