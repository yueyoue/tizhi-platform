import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { AuditService } from '../admin/audit.service';
import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { ErrorReporter, type ErrorEvent } from './error-reporter';
import type { MetricsSnapshot } from './observability-core';
import { RuntimeMetrics } from './runtime-metrics';
import {
  ErrorEventsResponseDtoClass,
  MetricsSnapshotDtoClass,
  parseErrorQuery,
} from './dto/observability.dto';

/**
 * 可观测后台只读面（T5.6）：错误上报查询 + 运行时关键指标。
 * system:read 权限（§6.2 仅系统管理员）+ 成功审计；与 FaultInjectionController 同模块装配。
 */
@ApiTags('admin')
@Controller('admin/observability')
@UseGuards(AccessTokenGuard, RbacGuard)
export class ObservabilityAdminController {
  constructor(
    private readonly reporter: ErrorReporter,
    private readonly metrics: RuntimeMetrics,
    private readonly audit: AuditService,
  ) {}

  @Get('errors')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '错误上报列表（system:read）' })
  @ApiOkResponse({ type: ErrorEventsResponseDtoClass })
  async errors(
    @Query() query: unknown,
    @AuthUser() user: { userId: string },
    @Req() req: AdminRequest,
  ): Promise<{ items: ErrorEvent[]; total: number }> {
    const parsed = parseErrorQuery(query ?? {});
    const items = this.reporter.list(parsed);
    await this.audit.record({
      actorId: user.userId,
      actorRole: req.adminRole ?? null,
      action: 'observability.errors.read',
      resource: 'system',
      result: 'success',
      method: req.method ?? 'GET',
      path: req.url ?? '/v1/admin/observability/errors',
      ip: req.ip,
      userAgent:
        typeof req.headers?.['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
    });
    return { items, total: items.length };
  }

  @Get('metrics')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '运行时关键指标：请求量/错误率/延迟/P95（system:read）' })
  @ApiOkResponse({ type: MetricsSnapshotDtoClass })
  async snapshot(
    @AuthUser() user: { userId: string },
    @Req() req: AdminRequest,
  ): Promise<MetricsSnapshot> {
    const result = this.metrics.snapshot();
    await this.audit.record({
      actorId: user.userId,
      actorRole: req.adminRole ?? null,
      action: 'observability.metrics.read',
      resource: 'system',
      result: 'success',
      method: req.method ?? 'GET',
      path: req.url ?? '/v1/admin/observability/metrics',
      ip: req.ip,
      userAgent:
        typeof req.headers?.['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
    });
    return result;
  }
}
