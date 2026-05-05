import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.string().default('3000').transform(Number),
  MONGODB_URI: z.string().default('mongodb://localhost:27017'),
  LOG_LEVEL: z.string().optional().default('info'),

  // Redis 配置
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.string().default('6379').transform(Number),
  REDIS_PASSWORD: z.string().optional().default(''),
  REDIS_DB: z.string().default('0').transform(Number),

  // JWT 配置
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_ACCESS_TOKEN_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),

  // 短信服务配置
  SMS_PROVIDER: z.enum(['aliyun', 'tencent', 'mock']).default('mock'),
  SMS_ACCESS_KEY_ID: z.string().optional().default(''),
  SMS_ACCESS_KEY_SECRET: z.string().optional().default(''),
  SMS_SIGN_NAME: z.string().optional().default(''),
  SMS_TEMPLATE_CODE: z.string().optional().default(''),

  // 微信小程序配置
  WECHAT_APP_ID: z.string().optional().default(''),
  WECHAT_APP_SECRET: z.string().optional().default(''),
});

export type EnvConfig = z.infer<typeof envSchema>;
