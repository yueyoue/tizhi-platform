import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { AuditService } from '../admin/audit.service';
import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import type { MetricsOverviewDto } from './metrics-core';
import { MetricsOverviewDtoClass, parseMetricsQuery } from './dto/metrics.dto';
import { MetricsService } from './metrics.service';

/** 后台数据报表（T5.5）：system:read + 审计；口径与计算见 metrics-core */
@ApiTags('admin')
@Controller('admin/metrics')
@UseGuards(AccessTokenGuard, RbacGuard)
export class MetricsController {
  constructor(
    private readonly metrics: MetricsService,
    private readonly audit: AuditService,
  ) {}

  @Get('overview')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '经营看板：GMV/订单/评测完成率/转化漏斗（system:read）' })
  @ApiOkResponse({ type: MetricsOverviewDtoClass })
  async overview(
    @Query() query: unknown,
    @AuthUser() user: { userId: string },
    @Req() req: AdminRequest,
  ): Promise<MetricsOverviewDto> {
    const parsed = parseMetricsQuery(query ?? {});
    const result = await this.metrics.overview(parsed);
    await this.audit.record({
      actorId: user.userId,
      actorRole: req.adminRole ?? null,
      action: 'metrics.read',
      resource: 'system',
      result: 'success',
      method: req.method ?? 'GET',
      path: req.url ?? '/v1/admin/metrics/overview',
      ip: req.ip,
      userAgent:
        typeof req.headers?.['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
    });
    return result;
  }
}
