/**
 * 主路由配置
 *
 * 统一注册所有 API 路由
 * 包括健康检查、认证、设备管理和项目路由
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import deviceRoutes from './device.routes';
import demoRoutes from '../projects/demo/routes';
import { demoConfig } from '../projects/demo/config';

const router: Router = Router();

// 健康检查路由
router.use('/health', healthRoutes);

// 认证路由
router.use('/auth', authRoutes);

// 设备管理路由
router.use('/devices', deviceRoutes);

// Demo 项目路由
router.use(demoConfig.routes.prefix, demoRoutes);

export default router;
