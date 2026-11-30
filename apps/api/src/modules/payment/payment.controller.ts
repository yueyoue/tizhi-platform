import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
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
import { PaymentDto } from './dto/payment.dto';
import { PaymentService, PaymentView } from './payment.service';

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

function toPaymentDto(view: PaymentView): PaymentDto {
  const { payment } = view;
  return {
    id: payment.id,
    paymentNo: payment.paymentNo,
    orderId: payment.orderId,
    orderNo: view.orderNo,
    channel: payment.channel,
    tradeType: payment.tradeType,
    amountCents: payment.amountCents,
    status: payment.status,
    providerTradeNo: payment.providerTradeNo,
    payParams: (payment.payParams as Record<string, unknown> | null) ?? null,
    failReason: payment.failReason,
    createdAt: payment.createdAt.toISOString(),
    paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
    closedAt: payment.closedAt ? payment.closedAt.toISOString() : null,
  };
}

/**
 * 支付（T3.5）：发起支付 → 查询 → Mock 结果。
 *
 * 全部要求登录态且只操作本人支付单；真实回调（验签/幂等/对账）属 T3.6，本任务只提供
 * 调起参数与可测的三态闭环。金额只从订单带入（S1）。
 */
@ApiTags('payments')
@Controller('payments')
@UseGuards(AccessTokenGuard)
export class PaymentController {
  constructor(private readonly payments: PaymentService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: '发起支付（同一订单 pending 支付单幂等返回；JSAPI 必须带 openId）' })
  @ApiCreatedResponse({ type: PaymentDto })
  async create(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: UserRequest,
  ): Promise<PaymentDto> {
    const view = await this.payments.create(user.userId, body ?? {}, auditCtx(req));
    return toPaymentDto(view);
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: '支付单详情（仅本人；他人支付单 403 且写审计）' })
  @ApiOkResponse({ type: PaymentDto })
  async detail(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: UserRequest,
  ): Promise<PaymentDto> {
    const view = await this.payments.get(user.userId, id, auditCtx(req));
    return toPaymentDto(view);
  }

  @Post(':id/mock-result')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Mock 支付结果注入（仅 mock 通道）：success 推进订单已支付，fail 保留待支付',
  })
  @ApiOkResponse({ type: PaymentDto })
  async mockResult(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: UserRequest,
  ): Promise<PaymentDto> {
    const view = await this.payments.mockResult(user.userId, id, body ?? {}, auditCtx(req));
    return toPaymentDto(view);
  }
}
