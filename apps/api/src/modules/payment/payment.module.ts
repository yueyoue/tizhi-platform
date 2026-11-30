import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { loadEnv } from '../../config/env';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { AdminPaymentController } from './admin-payment.controller';
import { PaymentCallbackController } from './payment-callback.controller';
import { PaymentCallbackService } from './payment-callback.service';
import { PaymentController } from './payment.controller';
import { PaymentReconcileService } from './payment-reconcile.service';
import { PaymentService } from './payment.service';
import { PAYMENT_PROVIDER, createPaymentProvider } from './payment-provider';
import { WECHAT_CALLBACK_VERIFIER, WechatCallbackVerifier } from './wechat-callback.verifier';

/**
 * 支付（T3.5/T3.6）。
 * - 通道按环境选择（默认 mock）；
 * - 回调验签器按环境构造（证书/容忍窗口），缺证书时回调接口会返回可读错误而不是崩；
 * - 对账走后台 finance:read 权限 + 审计。
 */
@Module({
  imports: [AuthModule, AdminModule],
  controllers: [PaymentController, PaymentCallbackController, AdminPaymentController],
  providers: [
    PrismaService,
    PaymentService,
    PaymentCallbackService,
    PaymentReconcileService,
    {
      provide: PAYMENT_PROVIDER,
      useFactory: () => createPaymentProvider(loadEnv()),
    },
    {
      provide: WECHAT_CALLBACK_VERIFIER,
      useFactory: () => {
        const env = loadEnv();
        return new WechatCallbackVerifier(
          env.WECHAT_CERT_PEM ?? '',
          env.WECHAT_CALLBACK_TOLERANCE_SECONDS,
        );
      },
    },
  ],
})
export class PaymentModule {}
