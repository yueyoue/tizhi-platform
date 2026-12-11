import { Module } from '@nestjs/common';

import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { FaultInjectionController } from './fault.controller';
import { ObservabilityAdminController } from './observability.controller';
import { ObservabilityCoreModule } from './observability-core.module';

/**
 * 可观测（T5.6）：后台只读查询 + 非生产故障注入端点。
 * 直接导入 AuthModule（AccessTokenGuard）与 AdminModule（RbacGuard / AuditService），
 * 核心 providers 由 ObservabilityCoreModule 导出，与全局异常过滤器共享单例。
 */
@Module({
  imports: [AuthModule, AdminModule, ObservabilityCoreModule],
  controllers: [ObservabilityAdminController, FaultInjectionController],
})
export class ObservabilityModule {}
