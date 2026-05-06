/**
 * 开发环境配置
 *
 * 开发环境特定的配置项
 * 覆盖默认配置中的相应项
 *
 * @author guojianhong
 * @created 2025-01-XX
 * @copyright Copyright (c) 2025
 */

export default {
  server: {
    env: 'development',
  },
  redis: {
    keyPrefix: 'uni-admin:dev:',
  },
  sms: {
    provider: 'mock' as const,
  },
  logging: {
    level: 'debug',
  },
};
