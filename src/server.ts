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
import config from './config';
import logger from './shared/utils/logger';
import { databaseManager } from './shared/database';
import { redisManager } from './shared/redis';
import { demoConfig } from './projects/demo/config';
import waisikConfig from './projects/waisik/config';
import { loadServerConfig } from './config/server.config';
import { startServers } from './server/index';

async function startServer() {
  try {
    // 初始化 Redis 连接
    await redisManager.connect();

    // 初始化 demo 项目数据库连接
    // 如果 MONGODB_URI 已包含数据库名，则直接使用；否则拼接数据库名
    const baseUri = config.database.uri;
    const hasDbName = baseUri.split('/').length > 3; // mongodb://host:port/dbname 格式判断

    const demoDbUri = hasDbName
      ? baseUri.replace(/\/[^/]*$/, `/${demoConfig.database.name}`) // 替换数据库名
      : `${baseUri}/${demoConfig.database.name}`; // 拼接数据库名

    await databaseManager.connect(demoConfig.projectName, {
      uri: demoDbUri,
      options: {
        authSource: 'waisik_db',
      },
    });

    // 初始化 Waisik 项目数据库连接
    const waisikDbUri = hasDbName
      ? baseUri.replace(/\/[^/]*$/, `/${waisikConfig.database}`) // 替换数据库名
      : `${baseUri}/${waisikConfig.database}`; // 拼接数据库名

    await databaseManager.connect(waisikConfig.projectName, {
      uri: waisikDbUri,
      options: {
        authSource: 'waisik_db',
      },
    });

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
