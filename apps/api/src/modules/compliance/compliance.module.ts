import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { ComplianceAdminController } from './compliance-admin.controller';
import { ComplianceController } from './compliance.controller';
import { ComplianceService } from './compliance.service';

/**
 * 合规引擎（T2.8，需求 §4.3.2 / §4.4 / §5.1）。
 *
 * 判定逻辑在 `@tizhi/shared/compliance`（纯函数、词库复用 `ai.ts`）；本模块只做
 * 命中落库 + 后台只读面。`ComplianceService` 导出，T5.1 的六入口与 T3.2/T3.10/T4.1
 * 直接调用它，不再各自维护词表。
 *
 * 守卫复用 AdminModule 的 `RbacGuard`（越权 403 并写 denied 审计）与 AuthModule 的
 * `AccessTokenGuard`。
 */
@Module({
  imports: [AuthModule, AdminModule],
  controllers: [ComplianceController, ComplianceAdminController],
  providers: [PrismaService, ComplianceService],
  exports: [ComplianceService],
})
export class ComplianceModule {}
