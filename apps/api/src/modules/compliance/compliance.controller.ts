import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AuditService } from '../admin/audit.service';
import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { ComplianceService } from './compliance.service';
import {
  ComplianceCheckRequestDto,
  ComplianceCheckResultDto,
  CsReplyCheckRequestDto,
  complianceCheckBodySchema,
  csReplyCheckSchema,
  parseComplianceBody,
  toCheckDto,
} from './dto/compliance.dto';

/** 携带端上下文的请求（x-client 由中间件写入） */
interface ComplianceRequest extends AdminRequest {
  client?: string;
}

/**
 * 合规预检（T2.8，需求 §4.3.2 六位置 / §4.4 内容预检 / §5.1 合规管理）。
 *
 * 检查本身是「读动作」（只追加命中日志，不改业务数据），因此要求后台角色的
 * `compliance:read`；命中即写 `compliance_hit_logs`，日志写失败会抛错，不留无痕放行。
 */
@ApiTags('compliance')
@Controller('compliance')
@UseGuards(AccessTokenGuard, RbacGuard)
export class ComplianceController {
  constructor(
    private readonly compliance: ComplianceService,
    private readonly audit: AuditService,
  ) {}

  @Post('check')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('compliance', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '内容合规预检（命中即拦截；命中写命中记录，不存原文）' })
  @ApiBody({ type: ComplianceCheckRequestDto })
  @ApiOkResponse({ type: ComplianceCheckResultDto })
  async check(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: ComplianceRequest,
  ): Promise<ComplianceCheckResultDto> {
    const input = parseComplianceBody(complianceCheckBodySchema, body ?? {});
    const result = await this.compliance.check({
      ...input,
      actorId: user.userId,
      clientType: req.client,
    });
    return toCheckDto(result);
  }

  /**
   * T5.1 六入口之一：客服话术发送前的统一预检。
   * 场景由服务端固定（不接受调用方传 scene），命中即 400 并写命中日志与审计；
   * 客服角色按 §6.2 矩阵拥有 order:write，无需额外开 compliance 权限。
   */
  @Post('cs-reply')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('order', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '客服话术预检（命中即拒；cs_reply 场景统一留痕）' })
  @ApiBody({ type: CsReplyCheckRequestDto })
  @ApiOkResponse({ type: ComplianceCheckResultDto })
  async checkCsReply(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: ComplianceRequest,
  ): Promise<ComplianceCheckResultDto> {
    const input = parseComplianceBody(csReplyCheckSchema, body ?? {});
    const result = await this.compliance.check({
      scene: 'cs_reply',
      text: input.text,
      field: 'reply',
      subjectType: 'cs_reply',
      subjectId: input.subjectId,
      actorId: user.userId,
      clientType: req.client,
    });
    await this.audit.record({
      actorId: user.userId,
      actorRole: req.adminRole ?? null,
      action: 'compliance.cs_reply.check',
      resource: 'compliance',
      resourceId: input.subjectId ?? null,
      result: result.verdict === 'block' ? 'denied' : 'success',
      method: req.method ?? 'POST',
      path: req.url ?? '',
      ip: req.ip,
      userAgent:
        typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
    });
    if (result.verdict === 'block') {
      const terms = result.hits.map((hit) => hit.term).join('、');
      throw new BadRequestException(`客服话术命中禁用词（${terms}），请改写后再发送`);
    }
    return toCheckDto(result);
  }
}
