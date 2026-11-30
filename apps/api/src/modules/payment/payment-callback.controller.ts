import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AuditContext } from '../admin/audit.service';
import { PaymentCallbackAckDto } from './dto/payment-callback.dto';
import { PaymentCallbackService } from './payment-callback.service';

type RawRequest = {
  method?: string;
  url?: string;
  ip?: string;
  headers: Record<string, unknown>;
  rawBody?: string;
};

function auditCtx(req: RawRequest): AuditContext {
  const userAgent = req.headers['user-agent'];
  return {
    method: req.method ?? 'POST',
    path: req.url ?? '',
    ip: req.ip,
    userAgent: typeof userAgent === 'string' ? userAgent : undefined,
  };
}

/**
 * 支付回调（公开路由，不挂 AccessTokenGuard：由微信服务器直接调用）。
 * 可信性靠验签保证（V3 签名 + 时间戳容忍），Mock 回调只在 mock 通道开放。
 */
@ApiTags('payments')
@Controller('payments/callback')
export class PaymentCallbackController {
  constructor(private readonly callbacks: PaymentCallbackService) {}

  @Post('wechat')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '微信支付 V3 回调（验签 + 幂等；重复回调不重复改状态）' })
  @ApiOkResponse({ type: PaymentCallbackAckDto })
  async wechat(
    @Headers() headers: Record<string, string | undefined>,
    @Body() body: unknown,
    @Req() req: RawRequest,
  ): Promise<PaymentCallbackAckDto> {
    // 验签必须基于原始报文：app.ts 在 `/payments/callback/` 路径上保留了 rawBody
    const rawBody = req.rawBody ?? JSON.stringify(body ?? {});
    return this.callbacks.handleWechat(
      {
        signature: headers['wechatpay-signature'],
        timestamp: headers['wechatpay-timestamp'],
        nonce: headers['wechatpay-nonce'],
        serial: headers['wechatpay-serial'],
      },
      rawBody,
      auditCtx(req),
    );
  }

  @Post('mock')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mock 支付回调（仅 mock 通道；复现重复回调/失败路径）' })
  @ApiOkResponse({ type: PaymentCallbackAckDto })
  async mock(@Body() body: unknown, @Req() req: RawRequest): Promise<PaymentCallbackAckDto> {
    return this.callbacks.handleMock(body ?? {}, auditCtx(req));
  }
}
