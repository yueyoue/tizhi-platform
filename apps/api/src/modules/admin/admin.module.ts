import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdviceModule } from '../advice/advice.module';
import { AiModule } from '../ai/ai.module';
import { AuthModule } from '../auth/auth.module';
import { ReportModule } from '../report/report.module';
import { ScaleModule } from '../scale/scale.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AuditService } from './audit.service';
import { RbacGuard } from './rbac.guard';

/**
 * 后台 RBAC + 审计（T1.5），并承载量表 / 标签 / 建议库的后台读写接口。
 * 登录态复用 AuthModule（AccessTokenGuard / TokenService）；角色与权限矩阵来自 @tizhi/shared。
 */
@Module({
  imports: [AuthModule, ScaleModule, AdviceModule, ReportModule, AiModule],
  controllers: [AdminController],
  providers: [PrismaService, AdminService, AuditService, RbacGuard],
  exports: [AuditService, RbacGuard],
})
export class AdminModule {}
