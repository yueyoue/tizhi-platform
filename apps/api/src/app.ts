import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { json, urlencoded } from 'express';

import { AppModule } from './app.module';
import { clientContextMiddleware } from './common/client-context.middleware';
import { JsonLogger } from './common/json-logger';
import { createObservabilityMiddleware } from './common/observability.middleware';
import { RuntimeMetrics } from './modules/observability/runtime-metrics';

/** JSON 体上限：商品图片以 base64 内联上传，5MB 图片约 6.7MB 文本，留余量给校验层拦超限 */
const BODY_LIMIT = '12mb';

/** 组装应用（main 与 e2e 共用），统一前缀 /v1 + 中间件 + 错误体 */
export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true, bodyParser: false });

  // 自管 body 解析：默认 100kb 会把大图请求挡在业务校验之前（413→统一错误体 500）；
  // 提高上限后由 validateImageUpload 按 5MB 精确拦截并返回 400（安全验收 S6）
  app.use(
    json({
      limit: BODY_LIMIT,
      verify: (req, _res, buf) => {
        // 支付回调验签必须用原始报文：只对回调路径留存，避免大图请求也复制一份内存
        const url = (req as { url?: string }).url ?? '';
        if (url.includes('/payments/callback/')) {
          (req as { rawBody?: string }).rawBody = buf.toString('utf8');
        }
      },
    }),
  );
  app.use(urlencoded({ extended: true, limit: BODY_LIMIT }));

  app.useLogger(app.get(JsonLogger));

  // 全站 API 前缀（§2.5-5）：路由表无裸路由；未匹配路由抛 NotFoundException，
  // 由全局 HttpExceptionFilter 输出统一错误体
  app.setGlobalPrefix('v1');

  // 可观测：requestId 透传 + 请求指标采集（T5.6）
  app.use(
    createObservabilityMiddleware(app.get(RuntimeMetrics)) as unknown as (
      req: unknown,
      res: unknown,
      next: () => void,
    ) => void,
  );

  // x-client 端上下文（§2.5-4）
  app.use(
    clientContextMiddleware as unknown as (req: unknown, res: unknown, next: () => void) => void,
  );

  await app.init();
  return app;
}
