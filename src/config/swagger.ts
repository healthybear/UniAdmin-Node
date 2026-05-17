/**
 * Swagger 配置
 *
 * API 文档自动生成配置
 *
 * @author guojianhong
 * @created 2026-05-17
 */

import swaggerJsdoc from 'swagger-jsdoc';
import config from './index';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Uni Admin API',
      version: '1.0.0',
      description: '统一后台管理系统 API 文档',
      contact: {
        name: 'API Support',
        email: 'support@example.com',
      },
    },
    servers: [
      {
        url: config.server.publicUrl || `http://localhost:${config.server.port}`,
        description: '开发服务器',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: '在请求头中添加 JWT token: Authorization: Bearer <token>',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            code: {
              type: 'number',
              description: '错误码',
            },
            message: {
              type: 'string',
              description: '错误信息',
            },
            details: {
              description: '详细错误信息',
            },
            timestamp: {
              type: 'number',
              description: '时间戳',
            },
          },
        },
      },
    },
    security: [],
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/projects/*/controllers/*.ts',
  ],
};

export const swaggerSpec = swaggerJsdoc(options);
