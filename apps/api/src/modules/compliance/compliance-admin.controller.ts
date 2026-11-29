import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { ComplianceService } from './compliance.service';
import {
  ComplianceHitLogListDto,
  ComplianceRuleListDto,
  ComplianceStatsDto,
  complianceHitQuerySchema,
  complianceStatsQuerySchema,
  parseComplianceBody,
  toHitLogDto,
  toRuleListDto,
  toStatsDto,
} from './dto/compliance.dto';

/**
 * 合规后台只读面（T2.8，需求 §5.1）：规则目录、命中日志、拦截统计。
 *
 * 词库是代码资产（DEV_PROGRESS §1），后台**没有**写接口：改词必须走 PR 并递增规则集版本。
 * 规则目录需要 `compliance:config`（系统管理员视角），日志与统计需要 `compliance:read`（矩阵里
 * 运营/内容编辑/合规审核都有）。
 */
@ApiTags('admin')
@Controller('admin/compliance')
@UseGuards(AccessTokenGuard, RbacGuard)
export class ComplianceAdminController {
  constructor(private readonly compliance: ComplianceService) {}

  @Get('rules')
  @RequirePermission('compliance', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '合规规则目录（规则 ID / 适用场景 / 规则集版本与指纹，只读）' })
  @ApiOkResponse({ type: ComplianceRuleListDto })
  rules(): ComplianceRuleListDto {
    return toRuleListDto();
  }

  @Get('hits')
  @RequirePermission('compliance', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '命中日志（按场景/规则/业务对象过滤，只读、不存原文）' })
  @ApiOkResponse({ type: ComplianceHitLogListDto })
  async hits(@Query() query: unknown): Promise<ComplianceHitLogListDto> {
    const parsed = parseComplianceBody(complianceHitQuerySchema, query ?? {});
    const { items, total } = await this.compliance.listHits(parsed);
    return { items: items.map(toHitLogDto), total };
  }

  @Get('stats')
  @RequirePermission('compliance', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '拦截统计（窗口内按规则/按场景的命中数）' })
  @ApiOkResponse({ type: ComplianceStatsDto })
  async stats(@Query() query: unknown): Promise<ComplianceStatsDto> {
    const parsed = parseComplianceBody(complianceStatsQuerySchema, query ?? {});
    return toStatsDto(await this.compliance.stats(parsed));
  }
}
