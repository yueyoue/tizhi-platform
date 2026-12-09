import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { ComplianceAdminController } from './compliance-admin.controller';
import { ComplianceCoreModule } from './compliance-core.module';
import { ComplianceController } from './compliance.controller';

/**
 * 合规引擎（T2.8，需求 §4.3.2 / §4.4 / §5.1）。
 *
 * 判定逻辑在 `@tizhi/shared/compliance`（纯函数、词库复用 `ai.ts`）；内核
 * `ComplianceCoreModule` 提供 `ComplianceService`（命中落库），本模块在其上叠加
 * 后台只读面与六入口预检。T3.2/T3.10/T4.1/T5.1 都调用同一服务，不再各自维护词表。
 *
 * 守卫复用 AdminModule 的 `RbacGuard`（越权 403 并写 denied 审计）与 AuthModule 的
 * `AccessTokenGuard`。
 */
@Module({
  imports: [AuthModule, AdminModule, ComplianceCoreModule],
  controllers: [ComplianceController, ComplianceAdminController],
  providers: [PrismaService],
  // 重导出整个内核模块：Nest 不允许直接 export 未列入本模块 providers 的服务 token
  exports: [ComplianceCoreModule],
})
export class ComplianceModule {}
