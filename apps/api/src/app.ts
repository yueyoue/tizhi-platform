import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { clientContextMiddleware, RequestWithClient } from './common/client-context.middleware';
import { JsonLogger } from './common/json-logger';

interface NotFoundResponse {
  status(code: number): NotFoundResponse;
  json(body: unknown): void;
}

/** 组装应用（main 与 e2e 共用），统一前缀 /v1 + 中间件 + 错误体 */
export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  app.useLogger(app.get(JsonLogger));

  // 全站 API 前缀（§2.5-5）：路由表无裸路由
  app.setGlobalPrefix('v1');

  // x-client 端上下文（§2.5-4）
  app.use(clientContextMiddleware as unknown as (req: unknown, res: unknown, next: () => void) => void);

  await app.init();

  // 未匹配路由 → 统一错误体（挂在 Nest 路由之后）
  const httpAdapter = app.getHttpAdapter().getInstance() as {
    use(handler: (req: RequestWithClient, res: NotFoundResponse) => void): void;
  };
  httpAdapter.use((_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'route not found' });
  });

  return app;
}
