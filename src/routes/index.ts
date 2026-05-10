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
import { createWaisikRoutes } from '../projects/waisik/routes';
import waisikConfig from '../projects/waisik/config';
import { databaseManager } from '../shared/database';
import logger from '../shared/utils/logger';

/**
 * 创建主路由
 * 必须在数据库连接建立后调用
 */
export function createRoutes(): Router {
  const router: Router = Router();

  // 测试路由
  router.get('/test-main', (_req, res) => {
    res.json({ message: 'Main router working!' });
  });

  // 健康检查路由
  router.use('/health', healthRoutes);

  // 认证路由
  router.use('/auth', authRoutes);

  // 设备管理路由
  router.use('/devices', deviceRoutes);

  // Demo 项目路由
  router.use(demoConfig.routes.prefix, demoRoutes);

  // Waisik 项目路由
  const waisikConnection = databaseManager.getConnection(waisikConfig.projectName);
  if (waisikConnection) {
    const waisikRouter = createWaisikRoutes(waisikConnection);
    router.use(waisikConfig.routes.prefix, waisikRouter);
    logger.info(`Waisik routes registered at ${waisikConfig.routes.prefix}`);
    logger.info(`Waisik router stack length: ${waisikRouter.stack?.length || 0}`);
  } else {
    logger.warn(`Waisik database connection not found for project: ${waisikConfig.projectName}`);
  }

  return router;
}
