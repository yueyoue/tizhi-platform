import { BadRequestException, Inject, Injectable } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { PAYMENT_PROVIDER, PaymentProvider } from './payment-provider';

export interface ReconcileMismatch {
  paymentNo: string;
  localStatus: string;
  providerStatus: string;
}

export interface ReconcileError {
  paymentNo: string;
  message: string;
}

export interface ReconcileResult {
  date: string;
  channel: string;
  skipped: boolean;
  reason: string | null;
  localTotal: number;
  localSucceeded: number;
  localPending: number;
  checked: number;
  matched: number;
  mismatches: ReconcileMismatch[];
  errors: ReconcileError[];
}

/**
 * 支付日对账（T3.6，S2「日对账」）。
 *
 * 口径：取指定日（Asia/Shanghai）内创建的 pending / succeeded 支付单；
 * - Mock 通道没有远端对账单，**明确 skip 并给出原因**，不把「查不到」当差异（避免误报）；
 * - 真实通道逐笔 `queryPayment` 比对，输出 mismatches / errors，供运营复核。
 */
@Injectable()
export class PaymentReconcileService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async reconcile(dateInput?: string): Promise<ReconcileResult> {
    const date = dateInput ?? shanghaiDate(new Date());
    const start = new Date(`${date}T00:00:00+08:00`);
    if (Number.isNaN(start.getTime())) {
      throw new BadRequestException('对账日期非法');
    }
    const end = new Date(start.getTime() + 86_400_000);

    const payments = await this.prisma.payment.findMany({
      where: {
        createdAt: { gte: start, lt: end },
        status: { in: ['succeeded', 'pending'] },
      },
      orderBy: { createdAt: 'asc' },
    });
    const succeeded = payments.filter((row) => row.status === 'succeeded');

    const result: ReconcileResult = {
      date,
      channel: this.provider.name,
      skipped: false,
      reason: null,
      localTotal: payments.length,
      localSucceeded: succeeded.length,
      localPending: payments.length - succeeded.length,
      checked: 0,
      matched: 0,
      mismatches: [],
      errors: [],
    };

    if (this.provider.name === 'mock') {
      return {
        ...result,
        skipped: true,
        reason: 'Mock 通道无远端对账单，跳过比对（差异需真实通道或账单文件）',
      };
    }

    for (const payment of succeeded) {
      try {
        const remote = await this.provider.queryPayment(payment.paymentNo);
        result.checked += 1;
        if (remote.status === 'succeeded') {
          result.matched += 1;
        } else {
          result.mismatches.push({
            paymentNo: payment.paymentNo,
            localStatus: payment.status,
            providerStatus: remote.status,
          });
        }
      } catch (error) {
        result.errors.push({
          paymentNo: payment.paymentNo,
          message: error instanceof Error ? error.message.slice(0, 200) : '查单失败',
        });
      }
    }
    return result;
  }
}

/** en-CA 的日期格式即 YYYY-MM-DD */
function shanghaiDate(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(now);
}
