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
import { projectRegistry } from '../shared/project';
import logger from '../shared/utils/logger';

/**
 * 创建主路由
 * 必须在项目加载完成后调用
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

  // 自动注册所有已加载项目的路由
  const enabledProjects = projectRegistry.getEnabledProjects();

  for (const project of enabledProjects) {
    const runtimeInfo = projectRegistry.getRuntimeInfo(project.projectName);

    if (runtimeInfo && runtimeInfo.router) {
      router.use(project.routes.prefix, runtimeInfo.router);
      logger.info(`Project routes registered: ${project.projectName} at ${project.routes.prefix}`);
    } else {
      logger.warn(`Project router not found: ${project.projectName}`);
    }
  }

  // 项目信息 API 端点
  router.get('/projects', (_req, res) => {
    const stats = projectRegistry.getStatistics();
    const projects = projectRegistry.getEnabledProjects().map(project => {
      const runtimeInfo = projectRegistry.getRuntimeInfo(project.projectName);
      return {
        name: project.projectName,
        displayName: project.displayName,
        version: project.version,
        description: project.description,
        routePrefix: project.routes.prefix,
        status: runtimeInfo?.status || 'unknown',
        loadedAt: runtimeInfo?.loadedAt
      };
    });

    res.json({
      statistics: stats,
      projects
    });
  });

  return router;
}
