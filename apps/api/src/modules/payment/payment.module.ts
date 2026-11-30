import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { loadEnv } from '../../config/env';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { PAYMENT_PROVIDER, createPaymentProvider } from './payment-provider';

/**
 * 支付适配层（T3.5）。
 * 通道按环境选择（默认 mock，CI 与无商户号环境可用）；真实通道到位只替换 PAYMENT_PROVIDER 绑定。
 */
@Module({
  imports: [AuthModule, AdminModule],
  controllers: [PaymentController],
  providers: [
    PrismaService,
    PaymentService,
    {
      provide: PAYMENT_PROVIDER,
      useFactory: () => createPaymentProvider(loadEnv()),
    },
  ],
})
export class PaymentModule {}
