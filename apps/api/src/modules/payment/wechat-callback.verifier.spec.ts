import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { createCipheriv, createSign, generateKeyPairSync } from 'node:crypto';

import { WechatCallbackVerifier } from './wechat-callback.verifier';

/**
 * 微信回调验签/解密单测（T3.6）。
 * 用运行期生成的 RSA 密钥对与 AES-256-GCM 模拟微信平台证书与 APIv3 密钥，
 * 验证算法实现本身；真实证书与商户号只在部署环境注入（S8）。
 */
const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const API_V3_KEY = '0123456789abcdef0123456789abcdef'; // 32 字节
const NONCE = 'abcdefghijkl'; // 12 字节
const TIMESTAMP = '1793500000';

function sign(timestamp: string, nonce: string, body: string): string {
  return createSign('RSA-SHA256')
    .update(`${timestamp}\n${nonce}\n${body}\n`)
    .end()
    .sign(privateKey, 'base64');
}

function encrypt(
  payload: unknown,
  aad?: string,
): { ciphertext: string; nonce: string; associated_data?: string } {
  const cipher = createCipheriv(
    'aes-256-gcm',
    Buffer.from(API_V3_KEY, 'utf8'),
    Buffer.from(NONCE, 'utf8'),
  );
  if (aad) {
    cipher.setAAD(Buffer.from(aad, 'utf8'));
  }
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: Buffer.concat([encrypted, authTag]).toString('base64'),
    nonce: NONCE,
    ...(aad ? { associated_data: aad } : {}),
  };
}

describe('微信支付回调验签与解密（T3.6）', () => {
  const body = JSON.stringify({ event_type: 'TRANSACTION.SUCCESS' });
  const verifier = new WechatCallbackVerifier(publicKey, 300, () => Number(TIMESTAMP));

  it('合法签名通过；报文被篡改则拒绝', () => {
    const signature = sign(TIMESTAMP, NONCE, body);
    expect(() =>
      verifier.verify({ signature, timestamp: TIMESTAMP, nonce: NONCE }, body),
    ).not.toThrow();

    expect(() =>
      verifier.verify({ signature, timestamp: TIMESTAMP, nonce: NONCE }, `${body} `),
    ).toThrow(UnauthorizedException);
  });

  it('时间戳超出容忍窗口或缺少签名头时拒绝', () => {
    const signature = sign(TIMESTAMP, NONCE, body);
    const stale = new WechatCallbackVerifier(publicKey, 300, () => Number(TIMESTAMP) + 301);
    expect(() => stale.verify({ signature, timestamp: TIMESTAMP, nonce: NONCE }, body)).toThrow(
      UnauthorizedException,
    );

    expect(() => verifier.verify({ timestamp: TIMESTAMP, nonce: NONCE }, body)).toThrow(
      UnauthorizedException,
    );
  });

  it('resource 解密：AEAD_AES_256_GCM + AAD 正确还原明文', () => {
    const payload = { out_trade_no: 'PAY1', trade_state: 'SUCCESS', amount: { total: 7800 } };
    const encrypted = encrypt(payload, 'transaction');
    expect(verifier.decryptResource(encrypted, API_V3_KEY)).toEqual(payload);
  });

  it('密文被篡改或密钥长度不对时抛出 400', () => {
    const encrypted = encrypt({ a: 1 });
    const tampered = {
      ...encrypted,
      ciphertext: Buffer.from('tampered-ciphertext-block-0123456789', 'utf8').toString('base64'),
    };
    expect(() => verifier.decryptResource(tampered, API_V3_KEY)).toThrow(BadRequestException);
    expect(() => verifier.decryptResource(encrypted, 'short-key')).toThrow(BadRequestException);
  });
});
