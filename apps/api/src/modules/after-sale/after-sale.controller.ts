import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AuditContext } from '../admin/audit.service';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { AfterSaleService } from './after-sale.service';
import { toAfterSaleDto } from './after-sale.mapper';
import { AfterSaleDto, AfterSaleListDto } from './dto/after-sale.dto';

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
 * 用户端售后（T3.8）：申请与查询，仅本人订单；金额由服务端按订单项快照计算（S1）。
 */
@ApiTags('orders')
@Controller('orders')
@UseGuards(AccessTokenGuard)
export class AfterSaleController {
  constructor(private readonly afterSales: AfterSaleService) {}

  @Post(':id/after-sales')
  @ApiBearerAuth()
  @ApiOperation({
    summary: '申请售后（按订单项数量；completed 需在 7 天内；金额服务端计算）',
  })
  @ApiCreatedResponse({ type: AfterSaleDto })
  async apply(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: UserRequest,
  ): Promise<AfterSaleDto> {
    const created = await this.afterSales.apply(user.userId, id, body ?? {}, auditCtx(req));
    return toAfterSaleDto(created);
  }

  @Get(':id/after-sales')
  @ApiBearerAuth()
  @ApiOperation({ summary: '本人订单的售后记录（他人订单 403 + denied 审计）' })
  @ApiOkResponse({ type: AfterSaleListDto })
  async list(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: UserRequest,
  ): Promise<AfterSaleListDto> {
    const { items, total } = await this.afterSales.listForUser(user.userId, id, auditCtx(req));
    return { items: items.map((item) => toAfterSaleDto(item)), total };
  }
}
