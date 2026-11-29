import 'reflect-metadata';

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { createApp } from '../src/app';

/** 从代码生成 OpenAPI 契约（CI 重新生成并比对，防手改漂移） */
async function main(): Promise<void> {
  const app = await createApp();

  const config = new DocumentBuilder()
    .setTitle('中医体质养生平台 API')
    .setDescription('体质评测 → 养生建议 → 自营健康食品商城（非医疗服务）')
    .setVersion('1.0.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  const out = resolve(__dirname, '../../../packages/contracts/openapi/openapi.json');
  mkdirSync(resolve(out, '..'), { recursive: true });
  writeFileSync(out, `${JSON.stringify(document, null, 2)}\n`);

  await app.close();
  console.log(`openapi written: ${out}`);
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
