import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { ComplianceService } from './compliance.service';
import {
  ComplianceCheckRequestDto,
  ComplianceCheckResultDto,
  complianceCheckBodySchema,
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
  constructor(private readonly compliance: ComplianceService) {}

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
}
