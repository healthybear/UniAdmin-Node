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
