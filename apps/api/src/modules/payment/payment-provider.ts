import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';

import type { Env } from '../../config/env';

export type PaymentTradeTypeValue = 'APP' | 'JSAPI';

export interface CreatePaymentInput {
  paymentNo: string;
  /** 金额（分）：只由服务端从订单带入（S1） */
  amountCents: number;
  subject: string;
  tradeType: PaymentTradeTypeValue;
  /** JSAPI 必填：微信内支付需要用户 openid */
  openId?: string;
}

export interface CreatePaymentResult {
  providerTradeNo: string | null;
  /** 调起支付所需参数（真实通道为签名参数，Mock 为占位） */
  payParams: Record<string, unknown>;
}

export interface PaymentQueryResult {
  status: 'pending' | 'succeeded' | 'failed';
  providerTradeNo: string | null;
}

export interface RefundInput {
  paymentNo: string;
  amountCents: number;
  reason: string;
}

export interface RefundResult {
  refundNo: string;
}

/** 支付通道抽象（DEV_PROGRESS §8-3：Provider + Mock；真实通道到位只替换实现） */
export interface PaymentProvider {
  readonly name: 'mock' | 'wechat';
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  queryPayment(paymentNo: string): Promise<PaymentQueryResult>;
  closePayment(paymentNo: string): Promise<void>;
  refund(input: RefundInput): Promise<RefundResult>;
}

/** Nest 注入令牌 */
export const PAYMENT_PROVIDER = 'PAYMENT_PROVIDER';

/** Mock 通道：不发真实请求，返回可预期的调起参数（CI 与无商户号环境） */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock' as const;

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    return {
      providerTradeNo: `MOCK-${input.paymentNo}`,
      payParams: {
        provider: 'mock',
        tradeType: input.tradeType,
        prepayId: `mock-prepay-${input.paymentNo}`,
        amountCents: input.amountCents,
        subject: input.subject,
        ...(input.openId ? { openId: input.openId } : {}),
      },
    };
  }

  async queryPayment(paymentNo: string): Promise<PaymentQueryResult> {
    return { status: 'pending', providerTradeNo: `MOCK-${paymentNo}` };
  }

  async closePayment(): Promise<void> {
    // Mock 无远端支付单，关单直接成功
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    return { refundNo: `MOCKREF-${input.paymentNo}-${input.amountCents}` };
  }
}

export interface WechatPayConfig {
  appId?: string;
  mchId?: string;
  apiV3Key?: string;
  certPem?: string;
}

/**
 * 微信 APP 支付骨架（T3.5）。
 *
 * 已做：配置校验、tradeType 分支（APP / JSAPI）、JSAPI 缺 openid 报错、下单/查单/关单接口形态。
 * 未做：真实签名（商户私钥 + 平台证书）与 HTTP 调用——需商户号密钥，随 T3.6 支付回调一并联调；
 * 当前只抛可读错误，绝不发送伪造请求，避免把「骨架」当成「已接通」。
 */
export class WechatPayProvider implements PaymentProvider {
  readonly name = 'wechat' as const;

  constructor(private readonly config: WechatPayConfig) {}

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    this.assertConfigured();
    if (input.tradeType === 'JSAPI' && !input.openId) {
      throw new BadRequestException('JSAPI 支付必须提供 openId');
    }
    // APP 走 /v3/pay/transactions/app；JSAPI 走 /v3/pay/transactions/jsapi
    throw new ServiceUnavailableException(
      '微信支付尚未接入真实商户号：骨架已完成参数与配置校验，签名与下单联调随 T3.6 支付回调一起补齐',
    );
  }

  async queryPayment(): Promise<PaymentQueryResult> {
    this.assertConfigured();
    throw new ServiceUnavailableException('微信支付查单待联调（T3.6）');
  }

  async closePayment(): Promise<void> {
    this.assertConfigured();
    throw new ServiceUnavailableException('微信支付关单待联调（T3.6）');
  }

  async refund(): Promise<RefundResult> {
    this.assertConfigured();
    throw new ServiceUnavailableException('微信支付退款待联调（T3.8）');
  }

  private assertConfigured(): void {
    const { appId, mchId, apiV3Key } = this.config;
    if (!appId || !mchId || !apiV3Key) {
      throw new ServiceUnavailableException(
        '微信支付未配置：请设置 WECHAT_APPID / WECHAT_MCHID / WECHAT_API_V3_KEY',
      );
    }
  }
}

/** 按环境选择通道：默认 mock；wechat 需配齐商户号，否则启动期 env 校验就会拦下 */
export function createPaymentProvider(env: Env): PaymentProvider {
  if (env.PAYMENT_PROVIDER === 'wechat') {
    return new WechatPayProvider({
      appId: env.WECHAT_APPID,
      mchId: env.WECHAT_MCHID,
      apiV3Key: env.WECHAT_API_V3_KEY,
      certPem: env.WECHAT_CERT_PEM,
    });
  }
  return new MockPaymentProvider();
}
