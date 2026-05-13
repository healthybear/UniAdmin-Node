/**
 * 配置管理模块
 *
 * 根据运行环境加载相应的配置文件
 * 并从环境变量中读取敏感配置信息
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

import dotenv from 'dotenv';
import { envSchema } from './validation';
import defaultConfig from './default';
import developmentConfig from './development';
import productionConfig from './production';

// 根据 NODE_ENV 加载对应的环境变量文件
// 加载顺序（后加载的会覆盖先加载的）：
// 1. .env.{environment}.local - 环境特定私密配置（优先级最高）
// 2. .env.{environment} - 环境特定通用配置
// 3. .env.local - 全局本地覆盖配置（跨环境共享的本地配置）
// 4. .env - 全局默认配置（后备）
const nodeEnv = process.env.NODE_ENV || 'development';
dotenv.config({ path: `.env.${nodeEnv}.local` }); // 环境特定私密配置（优先级最高）
dotenv.config({ path: `.env.${nodeEnv}` }); // 环境特定通用配置
dotenv.config({ path: '.env.local' }); // 全局本地覆盖配置
dotenv.config(); // 全局默认配置（后备）

const env = envSchema.parse(process.env);

const configs: Record<string, any> = {
  development: { ...defaultConfig, ...developmentConfig },
  production: { ...defaultConfig, ...productionConfig },
  test: { ...defaultConfig },
};

const config = configs[env.NODE_ENV] || configs.development;

config.server.port = env.PORT;
config.server.env = env.NODE_ENV;
config.logging.level = env.LOG_LEVEL;
config.database.uri = env.MONGODB_URI;

// Redis 配置
config.redis.host = env.REDIS_HOST;
config.redis.port = env.REDIS_PORT;
config.redis.password = env.REDIS_PASSWORD;
config.redis.db = env.REDIS_DB;

// JWT 配置
config.jwt.secret = env.JWT_SECRET;
config.jwt.accessTokenExpiresIn = env.JWT_ACCESS_TOKEN_EXPIRES_IN;
config.jwt.refreshTokenExpiresIn = env.JWT_REFRESH_TOKEN_EXPIRES_IN;

// 短信服务配置
config.sms.provider = env.SMS_PROVIDER;
config.sms.accessKeyId = env.SMS_ACCESS_KEY_ID;
config.sms.accessKeySecret = env.SMS_ACCESS_KEY_SECRET;
config.sms.signName = env.SMS_SIGN_NAME;
config.sms.templateCode = env.SMS_TEMPLATE_CODE;

// 微信小程序配置
config.wechat.appId = env.WECHAT_APP_ID;
config.wechat.appSecret = env.WECHAT_APP_SECRET;

export default config;
export { env };

// 导出服务器配置模块（用于 HTTPS 支持）
export { loadServerConfig, logServerConfig, validateSSLConfig } from './server.config';
export type { ServerConfig, SSLConfig, ServerMode } from './server.config';
