/**
 * 服务器启动入口
 *
 * 初始化数据库和 Redis 连接，启动 HTTP 服务器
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

async function startServer() {
  try {
    // 初始化 Redis 连接
    await redisManager.connect();

    // 初始化 demo 项目数据库连接
    const demoDbUri = `${config.database.uri}/${demoConfig.database.name}`;
    await databaseManager.connect(demoConfig.projectName, {
      uri: demoDbUri,
      options: {
        authSource: 'waisik_db',
      },
    });

    // 初始化 Waisik 项目数据库连接
    const waisikDbUri = `${config.database.uri}/${waisikConfig.database}`;
    await databaseManager.connect(waisikConfig.projectName, {
      uri: waisikDbUri,
      options: {
        authSource: 'waisik_db',
      },
    });

    // 创建 Express 应用
    const app = createApp();

    // 启动服务器
    const server = app.listen(config.server.port, () => {
      logger.info(`Server is running on port ${config.server.port}`);
      logger.info(`Environment: ${config.server.env}`);
      logger.info(`Health check: http://localhost:${config.server.port}/health`);
    });

    // 优雅关闭
    const gracefulShutdown = async (signal: string) => {
      logger.info(`${signal} received, starting graceful shutdown`);

      server.close(async () => {
        logger.info('HTTP server closed');

        try {
          await Promise.all([
            databaseManager.disconnectAll(),
            redisManager.disconnect(),
          ]);
          logger.info('All connections closed');
          process.exit(0);
        } catch (error) {
          logger.error('Error during graceful shutdown', { error });
          process.exit(1);
        }
      });

      // 强制关闭超时
      setTimeout(() => {
        logger.error('Forced shutdown due to timeout');
        process.exit(1);
      }, 10000);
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
