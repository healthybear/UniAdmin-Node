/**
 * 服务器启动入口
 *
 * 使用项目注册机制自动发现和加载所有项目
 * 初始化数据库和 Redis 连接，启动 HTTP/HTTPS 服务器
 * 处理优雅关闭和异常捕获
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { createApp } from './app';
import logger from './shared/utils/logger';
import { redisManager } from './shared/redis';
import { projectRegistry, projectLoader } from './shared/project';
import { loadServerConfig } from './config/server.config';
import { startServers } from './server/index';

async function startServer() {
  try {
    logger.info('Starting server...');

    // ========== 1. 初始化 Redis 连接 ==========
    logger.info('Initializing Redis connection...');
    await redisManager.connect();

    // ========== 2. 自动发现并注册所有项目 ==========
    logger.info('Discovering projects...');
    await projectRegistry.discoverProjects();

    // 输出项目统计信息
    const stats = projectRegistry.getStatistics();
    logger.info('Project discovery completed', {
      total: stats.total,
      enabled: stats.enabled,
      disabled: stats.disabled
    });

    // ========== 3. 加载所有启用的项目 ==========
    logger.info('Loading projects...');
    const loadedCount = await projectLoader.loadAllProjects();

    if (loadedCount === 0) {
      logger.warn('No projects loaded, server will start with minimal functionality');
    }

    // ========== 4. 创建 Express 应用 ==========
    logger.info('Creating Express application...');
    const app = createApp();

    // ========== 5. 加载服务器配置并启动 ==========
    logger.info('Starting HTTP/HTTPS servers...');
    const serverConfig = loadServerConfig();
    const servers = startServers(app, serverConfig);

    logger.info('Server started successfully', {
      projectsLoaded: loadedCount,
      mode: serverConfig.mode,
      httpEnabled: serverConfig.http.enabled,
      httpsEnabled: serverConfig.https.enabled
    });

    // ========== 6. 设置优雅关闭 ==========
    const gracefulShutdown = async (signal: string) => {
      logger.info(`${signal} received, starting graceful shutdown`);

      // 关闭所有服务器
      const closePromises: Promise<void>[] = [];

      if (servers.http) {
        closePromises.push(
          new Promise((resolve) => {
            servers.http!.close(() => {
              logger.info('HTTP server closed');
              resolve();
            });
          })
        );
      }

      if (servers.https) {
        closePromises.push(
          new Promise((resolve) => {
            servers.https!.close(() => {
              logger.info('HTTPS server closed');
              resolve();
            });
          })
        );
      }

      // 强制关闭超时
      const timeout = setTimeout(() => {
        logger.error('Forced shutdown due to timeout');
        process.exit(1);
      }, 10000);

      try {
        // 等待服务器关闭
        await Promise.all(closePromises);

        // 卸载所有项目
        logger.info('Unloading projects...');
        await projectLoader.unloadAllProjects();

        // 关闭 Redis 连接
        logger.info('Closing Redis connection...');
        await redisManager.disconnect();

        clearTimeout(timeout);
        logger.info('Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        clearTimeout(timeout);
        logger.error('Error during graceful shutdown', { error });
        process.exit(1);
      }
    };

    // 监听关闭信号
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // ========== 7. 未捕获的异常处理 ==========
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
      process.exit(1);
    });

    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled Rejection', { reason });
      process.exit(1);
    });
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
}

// 启动服务器
startServer();
