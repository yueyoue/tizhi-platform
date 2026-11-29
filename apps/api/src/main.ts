import 'reflect-metadata';

import { createApp } from './app';
import { JsonLogger } from './common/json-logger';
import { loadEnv } from './config/env';

async function bootstrap(): Promise<void> {
  const env = loadEnv(); // 环境缺项启动即失败
  const logger = new JsonLogger();

  const app = await createApp();
  await app.listen(env.PORT, '0.0.0.0');

  logger.event('api.start', { port: env.PORT, nodeEnv: env.NODE_ENV });
}

void bootstrap();
