import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { clientContextMiddleware } from './common/client-context.middleware';
import { JsonLogger } from './common/json-logger';

/** 组装应用（main 与 e2e 共用），统一前缀 /v1 + 中间件 + 错误体 */
export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  app.useLogger(app.get(JsonLogger));

  // 全站 API 前缀（§2.5-5）：路由表无裸路由；未匹配路由抛 NotFoundException，
  // 由全局 HttpExceptionFilter 输出统一错误体
  app.setGlobalPrefix('v1');

  // x-client 端上下文（§2.5-4）
  app.use(
    clientContextMiddleware as unknown as (req: unknown, res: unknown, next: () => void) => void,
  );

  await app.init();
  return app;
}
