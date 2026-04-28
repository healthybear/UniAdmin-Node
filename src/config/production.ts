export default {
  server: {
    env: 'production',
  },
  logging: {
    level: 'info',
  },
  cors: {
    origin: ['https://app.example.com', 'https://admin.example.com'],
    credentials: true,
  },
};
