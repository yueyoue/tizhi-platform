import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AuditService } from '../admin/audit.service';
import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import {
  parseCallbackBody,
  reconcileSchema,
  PaymentReconcileResultDto,
} from './dto/payment-callback.dto';
import { PaymentReconcileService } from './payment-reconcile.service';

/**
 * 后台支付对账（T3.6）：`finance:read`（平台财务）+ 审计。
 * 与回调分开：对账是运营动作，不对外网开放。
 */
@ApiTags('admin')
@Controller('admin/payments')
@UseGuards(AccessTokenGuard, RbacGuard)
export class AdminPaymentController {
  constructor(
    private readonly reconcileService: PaymentReconcileService,
    private readonly audit: AuditService,
  ) {}

  @Post('reconcile')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('finance', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '支付日对账（不传日期默认今天，Asia/Shanghai）' })
  @ApiOkResponse({ type: PaymentReconcileResultDto })
  async reconcile(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<PaymentReconcileResultDto> {
    const parsed = parseCallbackBody(reconcileSchema, body);
    const result = await this.reconcileService.reconcile(parsed.date);
    const userAgent = req.headers['user-agent'];
    await this.audit.record({
      actorId: user.userId,
      actorRole: req.adminRole ?? null,
      action: 'payment.reconcile',
      resource: 'payment',
      result: 'success',
      method: req.method ?? 'POST',
      path: req.url ?? '',
      ip: req.ip,
      userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      after: {
        date: result.date,
        channel: result.channel,
        skipped: result.skipped,
        localSucceeded: result.localSucceeded,
        mismatches: result.mismatches.length,
        errors: result.errors.length,
      },
    });
    return result;
  }
}
