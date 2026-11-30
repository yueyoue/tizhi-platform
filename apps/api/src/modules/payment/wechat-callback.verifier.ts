import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { X509Certificate, createDecipheriv, createVerify } from 'node:crypto';
import type { KeyObject } from 'node:crypto';

/** 微信支付 V3 回调头（可缺省，缺省即拒绝） */
export interface WechatCallbackHeaders {
  signature?: string;
  timestamp?: string;
  nonce?: string;
  serial?: string;
}

/** 回调报文里的加密资源（AEAD_AES_256_GCM） */
export interface WechatEncryptedResource {
  ciphertext: string;
  nonce: string;
  associated_data?: string;
}

/**
 * 微信支付 V3 回调验签与解密（T3.6）。
 *
 * - 签名串：`timestamp\nnonce\nrawBody\n`，RSA-SHA256 验签，公钥取自平台证书（也接受 PEM 公钥）；
 * - 时间戳容忍窗口防重放（默认 300 秒，走 WECHAT_CALLBACK_TOLERANCE_SECONDS）；
 * - resource 解密：AEAD_AES_256_GCM，key 为 APIv3 密钥（32 字节），ciphertext 末尾 16 字节为 authTag。
 *
 * 纯 crypto 实现（不引入 SDK）：算法可单测，证书/密钥只在部署环境注入（S8）。
 */
export class WechatCallbackVerifier {
  constructor(
    private readonly certPem: string,
    private readonly toleranceSeconds = 300,
    private readonly nowSeconds: () => number = () => Math.floor(Date.now() / 1000),
  ) {}

  verify(headers: WechatCallbackHeaders, rawBody: string): void {
    const { signature, timestamp, nonce } = headers;
    if (!signature || !timestamp || !nonce) {
      throw new UnauthorizedException('微信回调缺少签名头（signature/timestamp/nonce）');
    }
    const ts = Number(timestamp);
    if (!Number.isInteger(ts) || ts <= 0) {
      throw new UnauthorizedException('微信回调时间戳非法');
    }
    if (Math.abs(this.nowSeconds() - ts) > this.toleranceSeconds) {
      throw new UnauthorizedException('微信回调时间戳超出容忍窗口');
    }

    const message = `${timestamp}\n${nonce}\n${rawBody}\n`;
    const verified = createVerify('RSA-SHA256')
      .update(message)
      .end()
      .verify(this.publicKey(), signature, 'base64');
    if (!verified) {
      throw new UnauthorizedException('微信回调验签失败');
    }
  }

  decryptResource(resource: WechatEncryptedResource, apiV3Key: string): Record<string, unknown> {
    const key = Buffer.from(apiV3Key, 'utf8');
    if (key.length !== 32) {
      throw new BadRequestException('WECHAT_API_V3_KEY 必须为 32 字节');
    }
    if (!resource?.ciphertext || !resource?.nonce) {
      throw new BadRequestException('微信回调缺少 resource.ciphertext/nonce');
    }
    const data = Buffer.from(resource.ciphertext, 'base64');
    if (data.length <= 16) {
      throw new BadRequestException('微信回调密文长度非法');
    }
    const authTag = data.subarray(data.length - 16);
    const ciphertext = data.subarray(0, data.length - 16);

    try {
      const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(resource.nonce, 'utf8'));
      if (resource.associated_data) {
        decipher.setAAD(Buffer.from(resource.associated_data, 'utf8'));
      }
      decipher.setAuthTag(authTag);
      const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
      return JSON.parse(plain) as Record<string, unknown>;
    } catch {
      throw new BadRequestException('微信回调密文解密失败');
    }
  }

  private publicKey(): KeyObject | string {
    try {
      return new X509Certificate(this.certPem).publicKey;
    } catch {
      // 非证书时按 PEM 公钥处理（单测与部分部署会直接给公钥）
      return this.certPem;
    }
  }
}

/** Nest 注入令牌 */
export const WECHAT_CALLBACK_VERIFIER = 'WECHAT_CALLBACK_VERIFIER';
