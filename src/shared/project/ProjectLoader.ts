/**
 * 项目加载器
 *
 * 负责项目的实际加载过程
 * 包括数据库连接、路由注册、生命周期钩子执行等
 */

import { Connection } from 'mongoose';
import { Router } from 'express';
import { ProjectConfig, ProjectLoadStatus } from './types';
import { projectRegistry } from './ProjectRegistry';
import { databaseManager } from '../database';
import { logger } from '../utils/logger';
import config from '../../config';

/**
 * 项目加载器类
 */
export class ProjectLoader {
  /**
   * 加载所有启用的项目
   *
   * @returns 成功加载的项目数量
   */
  async loadAllProjects(): Promise<number> {
    const projects = projectRegistry.getEnabledProjects();
    let successCount = 0;

    logger.info(`Starting to load ${projects.length} projects`);

    for (const project of projects) {
      try {
        await this.loadProject(project);
        successCount++;
      } catch (error) {
        logger.error(`Failed to load project: ${project.projectName}`, { error });

        // 更新运行时信息
        projectRegistry.updateRuntimeInfo(project.projectName, {
          status: ProjectLoadStatus.FAILED,
          error: error instanceof Error ? error : new Error(String(error))
        });
      }
    }

    logger.info(`Project loading completed`, {
      total: projects.length,
      success: successCount,
      failed: projects.length - successCount
    });

    return successCount;
  }

  /**
   * 加载单个项目
   *
   * @param project - 项目配置
   */
  async loadProject(project: ProjectConfig): Promise<void> {
    const startTime = Date.now();

    logger.info(`Loading project: ${project.projectName}`, {
      displayName: project.displayName,
      version: project.version
    });

    // 更新状态为加载中
    projectRegistry.updateRuntimeInfo(project.projectName, {
      status: ProjectLoadStatus.LOADING
    });

    try {
      // 1. 执行加载前钩子
      if (project.onBeforeLoad) {
        logger.debug(`Executing onBeforeLoad hook for ${project.projectName}`);
        await project.onBeforeLoad();
      }

      // 2. 初始化数据库连接
      const connection = await this.initializeDatabase(project);

      // 3. 创建路由
      const router = await this.createRouter(project, connection);

      // 4. 执行加载后钩子
      if (project.onAfterLoad) {
        logger.debug(`Executing onAfterLoad hook for ${project.projectName}`);
        await project.onAfterLoad();
      }

      // 5. 更新运行时信息
      projectRegistry.updateRuntimeInfo(project.projectName, {
        status: ProjectLoadStatus.LOADED,
        connection,
        router,
        loadedAt: new Date()
      });

      const duration = Date.now() - startTime;
      logger.info(`Project loaded successfully: ${project.projectName}`, {
        duration: `${duration}ms`
      });
    } catch (error) {
      logger.error(`Failed to load project: ${project.projectName}`, { error });
      throw error;
    }
  }

  /**
   * 初始化项目数据库连接
   *
   * @param project - 项目配置
   * @returns 数据库连接
   */
  private async initializeDatabase(project: ProjectConfig): Promise<Connection> {
    logger.debug(`Initializing database for ${project.projectName}`);

    // 构建数据库 URI
    const dbUri = this.buildDatabaseUri(project.database.name);

    // 连接数据库
    const connection = await databaseManager.connect(project.projectName, {
      uri: dbUri,
      options: {
        authSource: project.database.authSource || project.database.name,
        ...project.database.options
      }
    });

    logger.debug(`Database initialized for ${project.projectName}`, {
      database: project.database.name
    });

    return connection;
  }

  /**
   * 创建项目路由
   *
   * @param project - 项目配置
   * @param connection - 数据库连接
   * @returns 路由实例
   */
  private async createRouter(
    project: ProjectConfig,
    connection: Connection
  ): Promise<Router> {
    logger.debug(`Creating router for ${project.projectName}`);

    try {
      // 调用路由工厂函数
      const router = project.routes.factory(connection);

      // 应用项目级中间件
      if (project.routes.middlewares && project.routes.middlewares.length > 0) {
        logger.debug(`Applying ${project.routes.middlewares.length} middlewares for ${project.projectName}`);

        for (const middleware of project.routes.middlewares) {
          router.use(middleware);
        }
      }

      logger.debug(`Router created for ${project.projectName}`, {
        prefix: project.routes.prefix,
        middlewares: project.routes.middlewares?.length || 0
      });

      return router;
    } catch (error) {
      logger.error(`Failed to create router for ${project.projectName}`, { error });
      throw error;
    }
  }

  /**
   * 卸载项目
   *
   * @param projectName - 项目名称
   */
  async unloadProject(projectName: string): Promise<void> {
    const project = projectRegistry.getProject(projectName);
    if (!project) {
      throw new Error(`Project not found: ${projectName}`);
    }

    logger.info(`Unloading project: ${projectName}`);

    try {
      // 1. 执行卸载前钩子
      if (project.onBeforeUnload) {
        logger.debug(`Executing onBeforeUnload hook for ${projectName}`);
        await project.onBeforeUnload();
      }

      // 2. 关闭数据库连接
      await databaseManager.disconnect(projectName);

      // 3. 执行卸载后钩子
      if (project.onAfterUnload) {
        logger.debug(`Executing onAfterUnload hook for ${projectName}`);
        await project.onAfterUnload();
      }

      // 4. 更新运行时信息
      projectRegistry.updateRuntimeInfo(projectName, {
        status: ProjectLoadStatus.UNLOADED,
        connection: undefined,
        router: undefined,
        loadedAt: undefined
      });

      logger.info(`Project unloaded successfully: ${projectName}`);
    } catch (error) {
      logger.error(`Failed to unload project: ${projectName}`, { error });
      throw error;
    }
  }

  /**
   * 卸载所有项目
   */
  async unloadAllProjects(): Promise<void> {
    const projects = projectRegistry.getEnabledProjects();

    logger.info(`Unloading ${projects.length} projects`);

    // 按加载顺序的逆序卸载
    const reverseOrder = [...projects].reverse();

    for (const project of reverseOrder) {
      try {
        await this.unloadProject(project.projectName);
      } catch (error) {
        logger.error(`Failed to unload project: ${project.projectName}`, { error });
      }
    }

    logger.info('All projects unloaded');
  }

  /**
   * 重新加载项目
   *
   * @param projectName - 项目名称
   */
  async reloadProject(projectName: string): Promise<void> {
    logger.info(`Reloading project: ${projectName}`);

    await this.unloadProject(projectName);

    const project = projectRegistry.getProject(projectName);
    if (!project) {
      throw new Error(`Project not found: ${projectName}`);
    }

    await this.loadProject(project);

    logger.info(`Project reloaded successfully: ${projectName}`);
  }

  /**
   * 构建数据库 URI
   *
   * @param databaseName - 数据库名称
   * @returns 完整的数据库 URI
   */
  private buildDatabaseUri(databaseName: string): string {
    const baseUri = config.database.uri;

    // 检查 baseUri 是否已包含数据库名
    const hasDbName = baseUri.split('/').length > 3;

    if (hasDbName) {
      // 替换数据库名
      return baseUri.replace(/\/[^/]*(\?.*)?$/, `/${databaseName}$1`);
    } else {
      // 拼接数据库名
      return `${baseUri}/${databaseName}`;
    }
  }

  /**
   * 获取项目健康状态
   *
   * @param projectName - 项目名称
   * @returns 健康状态
   */
  async getProjectHealth(projectName: string): Promise<{
    status: 'healthy' | 'unhealthy' | 'degraded';
    details: Record<string, any>;
  }> {
    const project = projectRegistry.getProject(projectName);
    const runtimeInfo = projectRegistry.getRuntimeInfo(projectName);

    if (!project || !runtimeInfo) {
      return {
        status: 'unhealthy',
        details: { error: 'Project not found' }
      };
    }

    // 检查加载状态
    if (runtimeInfo.status !== ProjectLoadStatus.LOADED) {
      return {
        status: 'unhealthy',
        details: {
          loadStatus: runtimeInfo.status,
          error: runtimeInfo.error?.message
        }
      };
    }

    // 检查数据库连接
    const dbHealthy = runtimeInfo.connection?.readyState === 1;

    // 执行自定义健康检查
    let customHealth: any = null;
    if (project.health?.enabled && project.health.checker) {
      try {
        customHealth = await project.health.checker();
      } catch (error) {
        customHealth = {
          status: 'unhealthy',
          error: error instanceof Error ? error.message : String(error)
        };
      }
    }

    // 综合判断
    const isHealthy = dbHealthy && (!customHealth || customHealth.status === 'healthy');
    const isDegraded = dbHealthy && customHealth?.status === 'degraded';

    return {
      status: isHealthy ? 'healthy' : (isDegraded ? 'degraded' : 'unhealthy'),
      details: {
        loadStatus: runtimeInfo.status,
        database: dbHealthy ? 'connected' : 'disconnected',
        loadedAt: runtimeInfo.loadedAt,
        custom: customHealth
      }
    };
  }

  /**
   * 获取所有项目的健康状态
   *
   * @returns 所有项目的健康状态
   */
  async getAllProjectsHealth(): Promise<Record<string, any>> {
    const projects = projectRegistry.getAllProjects();
    const health: Record<string, any> = {};

    for (const project of projects) {
      health[project.projectName] = await this.getProjectHealth(project.projectName);
    }

    return health;
  }
}

// 导出单例
export const projectLoader = new ProjectLoader();
