/**
 * Demo 项目路由入口
 *
 * 注册 Demo 项目的所有路由
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Router } from 'express';
import userRoutes from './user.routes';

const router: Router = Router();

// 注册用户路由
router.use('/users', userRoutes);

export default router;
