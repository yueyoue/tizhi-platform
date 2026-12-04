import { ServiceUnavailableException } from '@nestjs/common';

import type { Env } from '../../config/env';

/** 开票输入：金额与抬头均由服务端从订单/请求组装，通道不自行定价 */
export interface InvoiceIssueInput {
  invoiceNo: string;
  orderNo: string;
  amountCents: number;
  titleType: 'personal' | 'company';
  title: string;
  taxNo?: string | null;
  email: string;
  phone?: string | null;
}

export interface InvoiceIssueResult {
  providerInvoiceNo: string;
  /** 真实通道回填电子票下载地址；Mock 无远端票据，返回 null */
  downloadUrl: string | null;
}

/** 开票通道抽象（DEV_PROGRESS §8-3：Provider + Mock；服务商凭证到位只替换实现） */
export interface InvoiceProvider {
  readonly name: 'mock' | 'external';
  issue(input: InvoiceIssueInput): Promise<InvoiceIssueResult>;
}

export const INVOICE_PROVIDER = 'INVOICE_PROVIDER';

/** Mock：不发真实请求，回执可预期；CI 与演示环境使用 */
export class MockInvoiceProvider implements InvoiceProvider {
  readonly name = 'mock' as const;

  async issue(input: InvoiceIssueInput): Promise<InvoiceIssueResult> {
    return {
      providerInvoiceNo: `MOCKINV-${input.invoiceNo}`,
      downloadUrl: null,
    };
  }
}

/**
 * 外部发票服务商骨架（T3.9）。
 * 只做配置校验，不发送伪造请求；真实开票/下载/红冲需服务商凭证与接口联调后再补。
 */
export class ExternalInvoiceProvider implements InvoiceProvider {
  readonly name = 'external' as const;

  constructor(private readonly apiKey: string) {}

  async issue(): Promise<InvoiceIssueResult> {
    if (!this.apiKey) {
      throw new ServiceUnavailableException('发票服务未配置：请设置 INVOICE_API_KEY');
    }
    throw new ServiceUnavailableException('真实开票待联调（T3.9）：需发票服务商接口与凭证');
  }
}

export function createInvoiceProvider(env: Env): InvoiceProvider {
  if (env.INVOICE_PROVIDER === 'external') {
    return new ExternalInvoiceProvider(env.INVOICE_API_KEY ?? '');
  }
  return new MockInvoiceProvider();
}
