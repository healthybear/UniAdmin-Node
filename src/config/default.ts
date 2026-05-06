/**
 * 默认配置
 *
 * 定义应用的默认配置项
 * 可被开发环境和生产环境配置覆盖
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

export default {
  server: {
    port: 3000,
    env: 'development',
  },
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
  },
  redis: {
    host: 'localhost',
    port: 6379,
    password: '',
    db: 0,
    keyPrefix: 'uni-admin:',
  },
  jwt: {
    secret: 'change-this-secret-in-production-at-least-32-characters',
    accessTokenExpiresIn: '15m',
    refreshTokenExpiresIn: '7d',
  },
  sms: {
    provider: 'mock' as 'aliyun' | 'tencent' | 'mock',
    accessKeyId: '',
    accessKeySecret: '',
    signName: '',
    templateCode: '',
    codeLength: 6,
    codeExpiresIn: 300,
    maxAttempts: 5,
  },
  wechat: {
    appId: '',
    appSecret: '',
  },
  logging: {
    level: 'info',
    dir: 'logs',
    maxSize: '20m',
    maxFiles: 30,
  },
  cors: {
    origin: '*',
    credentials: true,
  },
};
