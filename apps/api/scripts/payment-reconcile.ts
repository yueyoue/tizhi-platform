import 'reflect-metadata';

import { PrismaClient } from '@prisma/client';

import { loadEnv } from '../src/config/env';
import { createPaymentProvider } from '../src/modules/payment/payment-provider';
import { PaymentReconcileService } from '../src/modules/payment/payment-reconcile.service';
import type { PrismaService } from '../src/common/prisma.service';

/**
 * 支付日对账脚本（T3.6）。
 *
 * 用法：`pnpm --filter api reconcile:payments [YYYY-MM-DD]`（不传日期默认今天，Asia/Shanghai）
 * 输出 JSON 摘要；有差异或查单异常时进程退出码为 1，便于定时任务告警。
 * Mock 通道会明确输出 `skipped: true`，不把「没有对账单」当差异。
 */
async function main(): Promise<void> {
  const date = process.argv[2];
  const env = loadEnv();
  const prisma = new PrismaClient();
  const service = new PaymentReconcileService(
    prisma as unknown as PrismaService,
    createPaymentProvider(env),
  );
  try {
    const result = await service.reconcile(date);
    console.log(JSON.stringify(result, null, 2));
    if (result.mismatches.length > 0 || result.errors.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
