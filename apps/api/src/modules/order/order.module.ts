import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { AdminOrderController } from './admin-order.controller';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';

/**
 * 订单与状态机（T3.4）。
 * 用户端走 AccessTokenGuard；后台状态流转走 RbacGuard(requirePermission('order','write')) + 审计。
 */
@Module({
  imports: [AuthModule, AdminModule],
  controllers: [OrderController, AdminOrderController],
  providers: [PrismaService, OrderService],
  exports: [OrderService],
})
export class OrderModule {}
