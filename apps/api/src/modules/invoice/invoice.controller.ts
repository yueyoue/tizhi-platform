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
import { InvoiceDto } from './dto/invoice.dto';
import { InvoiceService } from './invoice.service';
import { toInvoiceDto } from './invoice.mapper';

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

/** 用户端电子发票（T3.9）：本人订单申请与状态查询，金额服务端计算（S1）。 */
@ApiTags('orders')
@Controller('orders')
@UseGuards(AccessTokenGuard)
export class InvoiceController {
  constructor(private readonly invoices: InvoiceService) {}

  @Post(':id/invoice')
  @ApiBearerAuth()
  @ApiOperation({ summary: '申请电子发票（一单一票；同参数重复申请幂等）' })
  @ApiCreatedResponse({ type: InvoiceDto })
  async apply(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: UserRequest,
  ): Promise<InvoiceDto> {
    return toInvoiceDto(await this.invoices.apply(user.userId, id, body ?? {}, auditCtx(req)));
  }

  @Get(':id/invoice')
  @ApiBearerAuth()
  @ApiOperation({ summary: '查询发票申请状态（仅本人订单）' })
  @ApiOkResponse({ type: InvoiceDto })
  async get(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: UserRequest,
  ): Promise<InvoiceDto> {
    return toInvoiceDto(await this.invoices.getForUser(user.userId, id, auditCtx(req)));
  }
}
