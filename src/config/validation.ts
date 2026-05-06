/**
 * 环境变量验证
 *
 * 使用 Zod 验证环境变量的格式和有效性
 * 确保应用启动时所有必需的配置都已正确设置
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import { z } from 'zod';

/** 环境变量验证 Schema */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'), // 运行环境
  PORT: z.string().default('3000').transform(Number), // 服务端口
  MONGODB_URI: z.string().default('mongodb://localhost:27017'), // MongoDB 连接地址
  LOG_LEVEL: z.string().optional().default('info'), // 日志级别

  // Redis 配置
  REDIS_HOST: z.string().default('localhost'), // Redis 主机地址
  REDIS_PORT: z.string().default('6379').transform(Number), // Redis 端口
  REDIS_PASSWORD: z.string().optional().default(''), // Redis 密码
  REDIS_DB: z.string().default('0').transform(Number), // Redis 数据库编号

  // JWT 配置
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'), // JWT 密钥（至少32字符）
  JWT_ACCESS_TOKEN_EXPIRES_IN: z.string().default('15m'), // 访问令牌过期时间
  JWT_REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'), // 刷新令牌过期时间

  // 短信服务配置
  SMS_PROVIDER: z.enum(['aliyun', 'tencent', 'mock']).default('mock'), // 短信服务提供商
  SMS_ACCESS_KEY_ID: z.string().optional().default(''), // 短信服务 Access Key ID
  SMS_ACCESS_KEY_SECRET: z.string().optional().default(''), // 短信服务 Access Key Secret
  SMS_SIGN_NAME: z.string().optional().default(''), // 短信签名
  SMS_TEMPLATE_CODE: z.string().optional().default(''), // 短信模板代码

  // 微信小程序配置
  WECHAT_APP_ID: z.string().optional().default(''), // 微信小程序 App ID
  WECHAT_APP_SECRET: z.string().optional().default(''), // 微信小程序 App Secret
});

export type EnvConfig = z.infer<typeof envSchema>;
