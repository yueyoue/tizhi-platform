import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AuthModule } from '../auth/auth.module';
import { ConsentController } from './consent.controller';
import { ConsentService } from './consent.service';
import { HealthConsentGuard } from './health-consent.guard';

/**
 * 协议与同意（T1.3）。
 * 导出 ConsentService / HealthConsentGuard，供评测等敏感处理模块复用（T2.4 接入）。
 */
@Module({
  imports: [AuthModule],
  controllers: [ConsentController],
  providers: [PrismaService, ConsentService, HealthConsentGuard],
  exports: [ConsentService, HealthConsentGuard],
})
export class ConsentModule {}
