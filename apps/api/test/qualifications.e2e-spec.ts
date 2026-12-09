import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { createApp } from '../src/app';
import {
  QUALIFICATION_DISCLAIMER,
  QUALIFICATION_DOC_KEYS,
  QUALIFICATION_STANDARD,
} from '../src/modules/qualifications/qualifications.service';

describe('关于页资质公示 e2e（T5.3 验收 / §4.3.3 / §8 / A12）', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('未登录可访问：公开资质公示返回 200', async () => {
    const res = await request(app.getHttpServer()).get('/v1/site/qualifications').expect(200);
    expect(res.body).toBeDefined();
  });

  it('四项证照齐全：营业执照/食品经营许可/ICP/APP 备案，均为 mock 图占位', async () => {
    const res = await request(app.getHttpServer()).get('/v1/site/qualifications').expect(200);
    const docs = res.body.docs as Array<{
      key: string;
      title: string;
      number: string;
      image: string;
    }>;
    expect(Array.isArray(docs)).toBe(true);
    expect(docs.map((doc) => doc.key)).toEqual([...QUALIFICATION_DOC_KEYS]);
    expect(docs).toHaveLength(4);
    for (const doc of docs) {
      expect(doc.title).toBeTruthy();
      expect(doc.number).toContain('示例');
      expect(doc.image).toMatch(/^mock:\/\//);
    }
    const titles = docs.map((doc) => doc.title);
    expect(titles).toContain('营业执照');
    expect(titles).toContain('食品经营许可证');
    expect(titles).toContain('ICP 备案号');
    expect(titles).toContain('APP 备案号');
  });

  it('第五项模型登记齐全：模型名称 + 备案号 + 登记信息', async () => {
    const res = await request(app.getHttpServer()).get('/v1/site/qualifications').expect(200);
    const model = res.body.modelRegistration;
    expect(model.modelName).toContain('示例');
    expect(model.filingNo).toBeTruthy();
    expect(model.registrationNo).toBeTruthy();
    expect(model.note).toBeTruthy();
  });

  it('标准依据与演示声明：关于页含 GB/T 46939—2025 且不伪造真实资质', async () => {
    const res = await request(app.getHttpServer()).get('/v1/site/qualifications').expect(200);
    expect(res.body.standard).toBe(QUALIFICATION_STANDARD);
    expect(res.body.standard).toContain('GB/T 46939—2025');
    expect(res.body.disclaimer).toBe(QUALIFICATION_DISCLAIMER);
    expect(res.body.disclaimer).toContain('演示');
  });
});
