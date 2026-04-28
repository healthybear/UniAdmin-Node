import dotenv from 'dotenv';
import { envSchema } from './validation';
import defaultConfig from './default';
import developmentConfig from './development';
import productionConfig from './production';

dotenv.config();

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

export default config;
export { env };
