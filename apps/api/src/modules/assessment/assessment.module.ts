import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AuthModule } from '../auth/auth.module';
import { ConsentModule } from '../consent/consent.module';
import { AssessmentController } from './assessment.controller';
import { AssessmentService } from './assessment.service';

/**
 * 评测会话（T2.4）：健康数据首次落库。
 * 登录态来自 AuthModule，健康数据单独同意来自 ConsentModule（HealthConsentGuard）。
 */
@Module({
  imports: [AuthModule, ConsentModule],
  controllers: [AssessmentController],
  providers: [PrismaService, AssessmentService],
})
export class AssessmentModule {}
