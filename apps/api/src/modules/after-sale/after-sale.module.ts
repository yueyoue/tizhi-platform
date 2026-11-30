import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { loadEnv } from '../../config/env';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { PAYMENT_PROVIDER, createPaymentProvider } from '../payment/payment-provider';
import { AfterSaleController } from './after-sale.controller';
import { AfterSaleService } from './after-sale.service';
import { AdminAfterSaleController } from './admin-after-sale.controller';

/**
 * 售后与退款（T3.8）。
 * 退款复用支付通道抽象（PAYMENT_PROVIDER）：Mock 秒成功，微信骨架报「未接入」。
 */
@Module({
  imports: [AuthModule, AdminModule],
  controllers: [AfterSaleController, AdminAfterSaleController],
  providers: [
    PrismaService,
    AfterSaleService,
    {
      provide: PAYMENT_PROVIDER,
      useFactory: () => createPaymentProvider(loadEnv()),
    },
  ],
})
export class AfterSaleModule {}
