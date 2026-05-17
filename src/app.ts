/**
 * Express 应用配置
 *
 * 创建和配置 Express 应用实例
 * 注册中间件、路由和错误处理器
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';
import config from './config';
import { swaggerSpec } from './config/swagger';
import { errorHandler } from './shared/middlewares/errorHandler';
import { notFound } from './shared/middlewares/notFound';
import { requestLogger } from './shared/middlewares/requestLogger';
import logger from './shared/utils/logger';
import { createRoutes } from './routes';

export function createApp(): Application {
  const app = express();

  // 安全中间件
  app.use(helmet());

  // CORS 配置
  app.use(
    cors({
      origin: config.cors.origin,
      credentials: config.cors.credentials,
    })
  );

  // 压缩响应
  app.use(compression());

  // 请求体解析
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  // 请求日志
  app.use(requestLogger);

  // Swagger API 文档
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Uni Admin API Docs',
  }));

  // 注册所有路由（必须在数据库连接建立后调用）
  app.use(createRoutes());

  // 404 处理
  app.use(notFound);

  // 全局错误处理
  app.use(errorHandler);

  logger.info('Express application initialized');

  return app;
}
