/**
 * 服务器启动入口
 *
 * 初始化数据库和 Redis 连接，启动 HTTP/HTTPS 服务器
 * 处理优雅关闭和异常捕获
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { createApp } from './app';
import logger from './shared/utils/logger';
import { databaseManager } from './shared/database';
import { redisManager } from './shared/redis';
import { projectRegistry, projectLoader } from './shared/project';
import { loadServerConfig } from './config/server.config';
import { startServers } from './server/index';

async function startServer() {
  try {
    // 初始化 Redis 连接
    await redisManager.connect();

    // 自动发现并注册所有项目
    logger.info('Discovering projects...');
    await projectRegistry.discoverProjects();

    const stats = projectRegistry.getStatistics();
    logger.info('Project discovery complete', {
      total: stats.total,
      enabled: stats.enabled,
      disabled: stats.disabled
    });

    // 加载所有启用的项目
    logger.info('Loading projects...');
    const loadedCount = await projectLoader.loadAllProjects();
    logger.info(`Successfully loaded ${loadedCount} projects`);

    // 创建 Express 应用
    const app = createApp();

    // 加载服务器配置
    const serverConfig = loadServerConfig();

    // 启动服务器（HTTP 和/或 HTTPS）
    const servers = startServers(app, serverConfig);

    // 优雅关闭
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
        await Promise.all(closePromises);

        // 卸载所有项目
        logger.info('Unloading all projects...');
        await projectLoader.unloadAllProjects();

        await Promise.all([
          databaseManager.disconnectAll(),
          redisManager.disconnect(),
        ]);
        clearTimeout(timeout);
        logger.info('All connections closed');
        process.exit(0);
      } catch (error) {
        clearTimeout(timeout);
        logger.error('Error during graceful shutdown', { error });
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // 未捕获的异常处理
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

startServer();
