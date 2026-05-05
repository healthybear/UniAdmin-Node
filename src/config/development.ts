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
