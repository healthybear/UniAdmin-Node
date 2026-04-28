import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.string().default('3000').transform(Number),
  MONGODB_URI: z.string().default('mongodb://localhost:27017'),
  LOG_LEVEL: z.string().optional().default('info'),
});

export type EnvConfig = z.infer<typeof envSchema>;
