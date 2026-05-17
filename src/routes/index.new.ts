/**
 * 主路由配置
 *
 * 使用项目注册机制自动注册所有项目路由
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
 * 自动注册所有已加载项目的路由
 */
export function createRoutes(): Router {
  const router: Router = Router();

  // ========== 全局路由（不属于任何项目） ==========

  // 测试路由
  router.get('/test-main', (_req, res) => {
    res.json({
      message: 'Main router working!',
      timestamp: new Date().toISOString()
    });
  });

  // 健康检查路由
  router.use('/health', healthRoutes);

  // 认证路由
  router.use('/auth', authRoutes);

  // 设备管理路由
  router.use('/devices', deviceRoutes);

  // ========== 自动注册项目路由 ==========

  const projects = projectRegistry.getEnabledProjects();
  let registeredCount = 0;

  for (const project of projects) {
    try {
      const runtimeInfo = projectRegistry.getRuntimeInfo(project.projectName);

      if (!runtimeInfo?.router) {
        logger.warn(`Router not found for project: ${project.projectName}, skipping`);
        continue;
      }

      // 注册项目路由
      router.use(project.routes.prefix, runtimeInfo.router);

      registeredCount++;

      logger.info(`Routes registered for project: ${project.projectName}`, {
        prefix: project.routes.prefix,
        displayName: project.displayName
      });
    } catch (error) {
      logger.error(`Failed to register routes for project: ${project.projectName}`, { error });
    }
  }

  logger.info('Route registration completed', {
    totalProjects: projects.length,
    registered: registeredCount,
    failed: projects.length - registeredCount
  });

  // ========== 项目信息路由（可选） ==========

  // 获取所有项目信息
  router.get('/projects', (_req, res) => {
    const projects = projectRegistry.getAllProjects();
    const projectsInfo = projects.map(p => ({
      name: p.projectName,
      displayName: p.displayName,
      description: p.description,
      version: p.version,
      enabled: p.enabled,
      routePrefix: p.routes.prefix,
      status: projectRegistry.getRuntimeInfo(p.projectName)?.status
    }));

    res.json({
      code: 0,
      message: '获取项目列表成功',
      data: {
        projects: projectsInfo,
        statistics: projectRegistry.getStatistics()
      },
      timestamp: Date.now()
    });
  });

  return router;
}
