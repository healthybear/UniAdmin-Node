/**
 * 生产环境配置
 *
 * 生产环境特定的配置项
 * 覆盖默认配置中的相应项
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

export default {
  server: {
    env: 'production',
  },
  redis: {
    keyPrefix: 'uni-admin:prod:',
  },
  jwt: {
    accessTokenExpiresIn: '15m',
    refreshTokenExpiresIn: '7d',
  },
  sms: {
    maxAttempts: 3,
  },
  logging: {
    level: 'info',
  },
  cors: {
    origin: ['https://app.example.com', 'https://admin.example.com'],
    credentials: true,
  },
};
