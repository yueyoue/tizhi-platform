import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { createApp } from '../src/app';

describe('API 骨架 e2e（T0.2 验收）', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /v1/health 返回 200', async () => {
    const res = await request(app.getHttpServer()).get('/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /v1/client/capabilities 返回 200，缺 x-client 落 android', async () => {
    const res = await request(app.getHttpServer()).get('/v1/client/capabilities').expect(200);
    expect(res.body.client).toBe('android');
    expect(res.body.capabilities.shop).toBe(true);
  });

  it('按 x-client 返回不同开关', async () => {
    const wx = await request(app.getHttpServer())
      .get('/v1/client/capabilities')
      .set('x-client', 'wxmini')
      .expect(200);
    expect(wx.body.client).toBe('wxmini');
    expect(wx.body.capabilities.aiReport).toBe(false);

    const web = await request(app.getHttpServer())
      .get('/v1/client/capabilities')
      .set('x-client', 'web')
      .expect(200);
    expect(web.body.capabilities.shop).toBe(false);
  });

  it('路由表无裸路由：/health 与未知路由均 404 且统一错误体', async () => {
    const bare = await request(app.getHttpServer()).get('/health').expect(404);
    expect(bare.body.code).toBe('NOT_FOUND');
    expect(bare.body.message).toMatch(/Cannot GET \/health/);

    const unknown = await request(app.getHttpServer()).get('/v1/nope').expect(404);
    expect(unknown.body.code).toBe('NOT_FOUND');
  });
});
