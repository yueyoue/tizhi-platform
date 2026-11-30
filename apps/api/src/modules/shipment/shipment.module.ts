import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { AdminShipmentController } from './admin-shipment.controller';
import { LOGISTICS_PROVIDER, MockLogisticsProvider } from './logistics-provider';
import { ShipmentController } from './shipment.controller';
import { ShipmentService } from './shipment.service';

/**
 * 发货与物流（T3.7）。
 * 物流通道以令牌注入：当前 Mock；接真实快递查询时只替换 LOGISTICS_PROVIDER 绑定。
 */
@Module({
  imports: [AuthModule, AdminModule],
  controllers: [AdminShipmentController, ShipmentController],
  providers: [
    PrismaService,
    ShipmentService,
    { provide: LOGISTICS_PROVIDER, useClass: MockLogisticsProvider },
  ],
})
export class ShipmentModule {}
