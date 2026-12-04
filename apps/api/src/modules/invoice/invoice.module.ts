import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { loadEnv } from '../../config/env';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { InvoiceController } from './invoice.controller';
import { INVOICE_PROVIDER, createInvoiceProvider } from './invoice-provider';
import { InvoiceService } from './invoice.service';

/** 电子发票（T3.9）：开票通道按环境选择，默认 Mock；重复申请由库级唯一键兜底。 */
@Module({
  imports: [AuthModule, AdminModule],
  controllers: [InvoiceController],
  providers: [
    PrismaService,
    InvoiceService,
    {
      provide: INVOICE_PROVIDER,
      useFactory: () => createInvoiceProvider(loadEnv()),
    },
  ],
})
export class InvoiceModule {}
