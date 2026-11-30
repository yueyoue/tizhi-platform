import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import { Client } from 'minio';

import { loadEnv } from '../../config/env';

/** 上传图片允许的类型（安全验收 S6：白名单 + 魔数双重校验，不信任 Content-Type） */
export const ALLOWED_IMAGE_TYPES: Readonly<
  Record<string, { ext: string; magic: (buf: Buffer) => boolean }>
> = {
  'image/jpeg': {
    ext: 'jpg',
    magic: (buf) => buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  'image/png': {
    ext: 'png',
    magic: (buf) =>
      buf.length > 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a,
  },
  'image/webp': {
    ext: 'webp',
    magic: (buf) =>
      buf.length > 12 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP',
  },
};

/** 单张图片大小上限（安全验收 S6） */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** 签名 URL 有效期（秒）：后台预览用，24h 后失效需重新获取 */
export const IMAGE_URL_EXPIRY_SECONDS = 24 * 60 * 60;

export interface StoredObject {
  key: string;
  size: number;
  contentType: string;
}

/** 对象存储抽象（换实现不动业务；单测用内存实现） */
export interface ObjectStorage {
  putObject(key: string, body: Buffer, contentType: string): Promise<void>;
  removeObject(key: string): Promise<void>;
  /** 私有桶签名 GET URL（安全验收 S6：不开放公开读） */
  presignedGetUrl(key: string, expirySeconds: number): Promise<string>;
}

/** 对象存储注入令牌（接口不能直接作 Nest 注入类型） */
export const OBJECT_STORAGE = 'OBJECT_STORAGE';

/** 内存实现（单测/无存储环境） */
export class InMemoryObjectStorage implements ObjectStorage {
  readonly objects = new Map<string, { body: Buffer; contentType: string }>();

  async putObject(key: string, body: Buffer, contentType: string): Promise<void> {
    this.objects.set(key, { body, contentType });
  }

  async removeObject(key: string): Promise<void> {
    this.objects.delete(key);
  }

  async presignedGetUrl(key: string, expirySeconds: number): Promise<string> {
    return `memory://signed/${encodeURIComponent(key)}?expires=${expirySeconds}`;
  }
}

/** 校验上传图片（安全验收 S6）：类型白名单 + 魔数 + 大小上限；返回规范 key 后缀 */
export function validateImageUpload(
  contentType: string,
  body: Buffer,
): { ext: string } | { error: string } {
  const spec = ALLOWED_IMAGE_TYPES[contentType];
  if (!spec) {
    return { error: `不支持的图片类型：${contentType}（仅允许 jpeg/png/webp）` };
  }
  if (body.length === 0) {
    return { error: '图片内容为空' };
  }
  if (body.length > MAX_IMAGE_BYTES) {
    return { error: `图片超过大小上限 ${MAX_IMAGE_BYTES / 1024 / 1024}MB` };
  }
  if (!spec.magic(body)) {
    return { error: '图片内容与声明类型不符（魔数校验未通过）' };
  }
  return { ext: spec.ext };
}

/** 生成对象 key：products/{productId}/{uuid}.{ext}（不落原始文件名，防路径注入） */
export function buildProductImageKey(productId: string, ext: string): string {
  return `products/${productId}/${randomUUID()}.${ext}`;
}

/** MinIO / S3 兼容实现（生产与 e2e 用；私有桶，读取只走签名 URL） */
@Injectable()
export class MinioObjectStorage implements ObjectStorage {
  private client: Client;
  private bucket: string;
  private ensured = false;

  constructor() {
    const env = loadEnv();
    const url = new URL(env.S3_ENDPOINT);
    this.client = new Client({
      endPoint: url.hostname,
      port: url.port ? Number(url.port) : url.protocol === 'https:' ? 443 : 80,
      useSSL: url.protocol === 'https:',
      accessKey: env.S3_ACCESS_KEY,
      secretKey: env.S3_SECRET_KEY,
    });
    this.bucket = env.S3_BUCKET;
  }

  private async ensureBucket(): Promise<void> {
    if (this.ensured) return;
    if (!(await this.client.bucketExists(this.bucket))) {
      await this.client.makeBucket(this.bucket);
    }
    this.ensured = true;
  }

  async putObject(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.ensureBucket();
    await this.client.putObject(this.bucket, key, body, body.length, {
      'Content-Type': contentType,
    });
  }

  async removeObject(key: string): Promise<void> {
    await this.ensureBucket();
    await this.client.removeObject(this.bucket, key);
  }

  async presignedGetUrl(key: string, expirySeconds: number): Promise<string> {
    return this.client.presignedGetObject(this.bucket, key, expirySeconds);
  }
}
