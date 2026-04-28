export default {
  server: {
    port: 3000,
    env: 'development',
  },
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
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
