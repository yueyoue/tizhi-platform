import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AuditContext } from '../admin/audit.service';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { LogisticsDto } from './dto/shipment.dto';
import { toShipmentDto } from './shipment.mapper';
import { ShipmentService } from './shipment.service';

type UserRequest = {
  method?: string;
  url?: string;
  ip?: string;
  headers: Record<string, unknown>;
};

function auditCtx(req: UserRequest): AuditContext {
  const userAgent = req.headers['user-agent'];
  return {
    method: req.method ?? 'GET',
    path: req.url ?? '',
    ip: req.ip,
    userAgent: typeof userAgent === 'string' ? userAgent : undefined,
  };
}

/**
 * 用户端物流查询（T3.7）：只能看本人订单，他人订单 403 并写 denied 审计（S4 延伸）。
 */
@ApiTags('orders')
@Controller('orders')
@UseGuards(AccessTokenGuard)
export class ShipmentController {
  constructor(private readonly shipments: ShipmentService) {}

  @Get(':id/logistics')
  @ApiBearerAuth()
  @ApiOperation({ summary: '查物流（本人订单；未发货 404；物流状态与事件来自 LogisticsProvider）' })
  @ApiOkResponse({ type: LogisticsDto })
  async logistics(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: UserRequest,
  ): Promise<LogisticsDto> {
    const view = await this.shipments.logisticsForUser(user.userId, id, auditCtx(req));
    return {
      shipment: toShipmentDto(view.shipment),
      status: view.tracking.status,
      events: view.tracking.events,
    };
  }
}
