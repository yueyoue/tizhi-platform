import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { createApp } from '../src/app';
import {
  PRIVACY_COLLECTED_CATEGORIES,
  PRIVACY_DISCLAIMER,
  PRIVACY_EFFECTIVE_AT,
  PRIVACY_POLICY_VERSION,
  PRIVACY_SDK_STATEMENT,
} from '../src/modules/privacy/privacy-policy.service';

describe('隐私政策与 SDK 清单 e2e（T5.4 / §4.7-3 / §9 / A9）', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('未登录可访问：公开隐私政策返回 200 且与协议版本对齐', async () => {
    const res = await request(app.getHttpServer()).get('/v1/site/privacy-policy').expect(200);
    expect(res.body.version).toBe(PRIVACY_POLICY_VERSION);
    expect(res.body.version).toBe('1.0.0');
    expect(res.body.effectiveAt).toBe(PRIVACY_EFFECTIVE_AT);
    expect(res.body.title).toBe('隐私政策');
    expect(res.body.intro).toBeTruthy();
  });

  it('正文含采集边界与健康数据单独同意（§4.1.3 / §9.1）', async () => {
    const res = await request(app.getHttpServer()).get('/v1/site/privacy-policy').expect(200);
    const sections = res.body.sections as Array<{ heading: string; body: string }>;
    expect(Array.isArray(sections)).toBe(true);
    const headings = sections.map((section) => section.heading);
    expect(headings).toContain('采集边界');
    expect(headings).toContain('健康数据的单独同意');
    expect(headings).toContain('第三方 SDK 清单');
    const body = sections.map((section) => section.body).join('\n');
    expect(body).toContain('人脸');
    expect(body).toContain('舌象');
    expect(body).toContain('单独同意');
  });

  it('收集项逐项列明字段、目的、必要性与保存期限（PIPL 第十七条）', async () => {
    const res = await request(app.getHttpServer()).get('/v1/site/privacy-policy').expect(200);
    const items = res.body.collectedItems as Array<{
      category: string;
      fields: string;
      purpose: string;
      necessity: string;
      retention: string;
    }>;
    expect(items.map((item) => item.category)).toEqual([...PRIVACY_COLLECTED_CATEGORIES]);
    for (const item of items) {
      expect(item.fields).toBeTruthy();
      expect(item.purpose).toBeTruthy();
      expect(item.necessity).toBeTruthy();
      expect(item.retention).toBeTruthy();
    }
    const health = items.find((item) => item.category === '健康与评测');
    expect(health?.necessity).toContain('单独同意');
  });

  it('SDK 清单逐项列明名称/提供方/用途/采集字段，并声明无采集类 SDK（§9.3）', async () => {
    const res = await request(app.getHttpServer()).get('/v1/site/privacy-policy').expect(200);
    expect(res.body.sdkStatement).toBe(PRIVACY_SDK_STATEMENT);
    expect(res.body.sdkStatement).toContain('未接入');
    const sdks = res.body.sdks as Array<{
      name: string;
      provider: string;
      purpose: string;
      fields: string;
      note: string;
    }>;
    expect(sdks.length).toBeGreaterThanOrEqual(3);
    for (const sdk of sdks) {
      expect(sdk.name).toBeTruthy();
      expect(sdk.provider).toBeTruthy();
      expect(sdk.purpose).toBeTruthy();
      expect(sdk.fields).toBeTruthy();
      expect(sdk.note).toBeTruthy();
    }
    expect(sdks.some((sdk) => sdk.name.includes('HttpURLConnection'))).toBe(true);
    expect(sdks.some((sdk) => sdk.provider === '未接入' && sdk.fields === '无')).toBe(true);
  });

  it('用户权利与联系方式齐全，且演示声明不伪造正式政策', async () => {
    const res = await request(app.getHttpServer()).get('/v1/site/privacy-policy').expect(200);
    const rights = res.body.rights as Array<{ title: string; description: string }>;
    const titles = rights.map((right) => right.title);
    expect(titles).toEqual(expect.arrayContaining(['查阅与复制', '删除', '撤回同意', '注销账号']));
    for (const right of rights) {
      expect(right.description).toBeTruthy();
    }
    expect(res.body.contact).toContain('演示占位');
    expect(res.body.disclaimer).toBe(PRIVACY_DISCLAIMER);
    expect(res.body.disclaimer).toContain('演示');
  });
});
