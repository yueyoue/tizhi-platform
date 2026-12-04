import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { AdminSupplyController } from './admin-supply.controller';
import { SupplierController } from './supplier.controller';
import { SupplyService } from './supply.service';

/**
 * 供货商域（T3.13）：供货商 self 域 + 平台管理域。
 * 角色权限沿用 RBAC §6.2，self 过滤在 SupplyService.self() 统一处理（S7）。
 */
@Module({
  imports: [AuthModule, AdminModule],
  controllers: [SupplierController, AdminSupplyController],
  providers: [PrismaService, SupplyService],
})
export class SupplyModule {}
