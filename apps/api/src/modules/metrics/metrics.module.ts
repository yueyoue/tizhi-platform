import { Module } from '@nestjs/common';

import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../../common/prisma.service';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';

/**
 * 后台数据报表（T5.5）：直接导入 AuthModule（AccessTokenGuard）与 AdminModule
 * （RbacGuard / AuditService），二者均由各自模块导出，避免 NestJS UnknownExportException。
 */
@Module({
  imports: [AuthModule, AdminModule],
  controllers: [MetricsController],
  providers: [PrismaService, MetricsService],
})
export class MetricsModule {}
