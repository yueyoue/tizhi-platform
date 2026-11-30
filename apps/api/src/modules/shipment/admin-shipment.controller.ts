import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { ShipmentDto, ShipmentListDto } from './dto/shipment.dto';
import { toShipmentDto } from './shipment.mapper';
import { ShipmentService } from './shipment.service';

/**
 * 后台发货（T3.7）：`order:write` 发货、`order:read` 查发货单。
 * 发货只允许「已支付 → 已发货」，与订单状态推进在同一事务内完成（S3 单控延伸）。
 */
@ApiTags('admin')
@Controller('admin/orders')
@UseGuards(AccessTokenGuard, RbacGuard)
export class AdminShipmentController {
  constructor(private readonly shipments: ShipmentService) {}

  @Post(':id/ship')
  @RequirePermission('order', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '发货（仅已支付订单；创建发货单并推进订单已发货）' })
  @ApiCreatedResponse({ type: ShipmentDto })
  async ship(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ShipmentDto> {
    const userAgent = req.headers['user-agent'];
    const shipment = await this.shipments.ship(
      id,
      body ?? {},
      {
        method: req.method ?? 'POST',
        path: req.url ?? '',
        ip: req.ip,
        userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      },
      { userId: user.userId, role: req.adminRole ?? null },
    );
    return toShipmentDto(shipment);
  }

  @Get(':id/shipments')
  @RequirePermission('order', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '按订单查发货单（单商户整单发货，通常 1 条）' })
  @ApiOkResponse({ type: ShipmentListDto })
  async list(@Param('id') id: string): Promise<ShipmentListDto> {
    const { items, total } = await this.shipments.listByOrder(id);
    return { items: items.map((item) => toShipmentDto(item)), total };
  }
}
