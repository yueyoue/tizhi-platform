import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuditLog } from '@prisma/client';
import { permissionsOf } from '@tizhi/shared';

import { AdviceService } from '../advice/advice.service';
import {
  AdviceEntryDto,
  AdviceEntryUpdateResponseDto,
  AdviceVersionDetailDto,
  AdviceVersionDto,
  AdviceVersionListDto,
  adviceEntryCreateSchema,
  adviceEntryUpdateSchema,
  adviceVersionCreateSchema,
  parseAdviceBody,
  toAdviceEntryDto,
  toAdviceVersionDto,
} from '../advice/dto/advice.dto';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { LabelGroupsDto, LabelUpdateResponseDto, parseLabelBody } from '../scale/dto/label.dto';
import {
  ScaleVersionDetailDto,
  ScaleVersionListDto,
  toScaleDetailDto,
  toScaleVersionDto,
} from '../scale/dto/scale.dto';
import {
  ReportTemplateDto,
  ReportTemplateListDto,
  parseReportBody,
  reportTemplateCreateSchema,
  toReportTemplateDto,
} from '../report/dto/report.dto';
import { ReportService } from '../report/report.service';
import { LabelService } from '../scale/label.service';
import { ScaleService } from '../scale/scale.service';
import { AdminService } from './admin.service';
import { AuditService } from './audit.service';
import {
  AdminMeDto,
  AdminUserListDto,
  AuditLogDto,
  AuditLogListDto,
  auditQuerySchema,
  parseAdminBody,
  RoleAssignmentResponseDto,
  RolesResponseDto,
  setRoleBodySchema,
  userQuerySchema,
} from './dto/admin.dto';
import { AdminRequest, RbacGuard } from './rbac.guard';
import { RequirePermission } from './require-permission.decorator';

function toAuditDto(row: AuditLog): AuditLogDto {
  return {
    id: row.id,
    actorId: row.actorId,
    actorRole: row.actorRole,
    action: row.action,
    resource: row.resource,
    resourceId: row.resourceId,
    result: row.result,
    method: row.method,
    path: row.path,
    ip: row.ip,
    userAgent: row.userAgent,
    before: row.before,
    after: row.after,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * 后台系统管理（T1.5）：角色权限 + 操作审计。
 * 所有接口需登录态 + 后台角色；越权由 RbacGuard 返回 403 并自动写审计。
 */
@ApiTags('admin')
@Controller('admin')
@UseGuards(AccessTokenGuard, RbacGuard)
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly audit: AuditService,
    private readonly scale: ScaleService,
    private readonly labels: LabelService,
    private readonly advice: AdviceService,
    private readonly reports: ReportService,
  ) {}

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: '当前后台账号的角色与权限位（未分配角色 403）' })
  @ApiOkResponse({ type: AdminMeDto })
  async me(@AuthUser() user: { userId: string }): Promise<AdminMeDto> {
    const assignment = await this.admin.findAssignment(user.userId);
    if (!assignment) {
      // RbacGuard 已拦下无角色用户，这里兜底避免出现「有登录态就返回空角色」
      throw new ForbiddenException('未分配后台角色');
    }
    return {
      userId: assignment.userId,
      role: assignment.role,
      permissions: [...permissionsOf(assignment.role)],
    };
  }

  @Get('roles')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '角色权限矩阵（后台菜单与权限页复用同一份）' })
  @ApiOkResponse({ type: RolesResponseDto })
  async roles(): Promise<RolesResponseDto> {
    return {
      items: this.admin.listRolePolicies().map((policy) => ({
        role: policy.role,
        permissions: [...policy.permissions],
      })),
    };
  }

  @Get('audit-logs')
  @RequirePermission('audit', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '审计日志查询/导出（按时间倒序，只读）' })
  @ApiOkResponse({ type: AuditLogListDto })
  async auditLogs(@Query() query: unknown): Promise<AuditLogListDto> {
    const parsed = parseAdminBody(auditQuerySchema, query ?? {});
    const { items, total } = await this.audit.list(parsed);
    return { items: items.map(toAuditDto), total };
  }

  @Get('users')
  @RequirePermission('user', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '用户列表（手机号服务端脱敏，不含健康内容）' })
  @ApiOkResponse({ type: AdminUserListDto })
  async users(@Query() query: unknown): Promise<AdminUserListDto> {
    const parsed = parseAdminBody(userQuerySchema, query ?? {});
    const { items, total } = await this.admin.listUsers(parsed);
    return {
      items: items.map((user) => ({
        userId: user.userId,
        phoneMasked: user.phoneMasked,
        providers: user.providers,
        createdAt: user.createdAt.toISOString(),
        deleted: user.deleted,
      })),
      total,
    };
  }

  @Get('scale/versions')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '量表版本列表（只读；后台没有任何增删题/改计分的路由）' })
  @ApiOkResponse({ type: ScaleVersionListDto })
  async scaleVersions(): Promise<ScaleVersionListDto> {
    const items = await this.scale.listVersions();
    return { items: items.map(toScaleVersionDto) };
  }

  @Get('scale/versions/:version')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '量表版本详情（只读，题目按 seq 升序）' })
  @ApiOkResponse({ type: ScaleVersionDetailDto })
  async scaleVersion(@Param('version') version: string): Promise<ScaleVersionDetailDto> {
    const detail = await this.scale.getVersion(version);
    if (!detail) {
      throw new NotFoundException('量表版本不存在');
    }
    return toScaleDetailDto(detail);
  }

  @Get('scale/labels')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '标签映射（按部位分组，只读）' })
  @ApiOkResponse({ type: LabelGroupsDto })
  async scaleLabels(): Promise<LabelGroupsDto> {
    const groups = await this.labels.listGrouped();
    return {
      groups: groups.map((group) => ({
        bodyPart: group.bodyPart,
        bodyPartLabel: group.bodyPartLabel,
        total: group.total,
        truncated: group.truncated,
        items: group.items,
      })),
    };
  }

  @Put('scale/questions/:seq/label')
  @RequirePermission('system', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新单题标签映射（部位/短语限定枚举，写审计含前后值）' })
  @ApiOkResponse({ type: LabelUpdateResponseDto })
  async updateScaleLabel(
    @AuthUser() user: { userId: string },
    @Param('seq') seqParam: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<LabelUpdateResponseDto> {
    const seq = Number(seqParam);
    if (!Number.isInteger(seq) || seq < 1) {
      throw new BadRequestException('题序必须为正整数');
    }
    const parsed = parseLabelBody(body ?? {});
    const result = await this.labels.updateQuestionLabel(seq, parsed.bodyPart, parsed.phraseCode);

    const userAgent = req.headers['user-agent'];
    await this.audit.record({
      actorId: user.userId,
      actorRole: req.adminRole ?? null,
      action: 'scale.label.update',
      resource: 'scale',
      resourceId: String(seq),
      result: 'success',
      method: req.method ?? 'PUT',
      path: req.url ?? '',
      ip: req.ip,
      userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      before: result.before
        ? {
            bodyPart: result.before.bodyPart,
            phraseCode: result.before.phraseCode,
            labelText: result.before.labelText,
          }
        : null,
      after: {
        bodyPart: result.after.bodyPart,
        phraseCode: result.after.phraseCode,
        labelText: result.after.labelText,
      },
    });

    return {
      before: result.before
        ? {
            seq: result.before.seq,
            dimension: result.before.dimension,
            phraseCode: result.before.phraseCode,
            labelText: result.before.labelText,
            bodyPart: result.before.bodyPart,
            bodyPartLabel: result.before.bodyPartLabel,
          }
        : null,
      after: {
        seq: result.after.seq,
        dimension: result.after.dimension,
        phraseCode: result.after.phraseCode,
        labelText: result.after.labelText,
        bodyPart: result.after.bodyPart,
        bodyPartLabel: result.after.bodyPartLabel,
      },
    };
  }

  @Get('advice/versions')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '建议库版本列表（含 draft）' })
  @ApiOkResponse({ type: AdviceVersionListDto })
  async adviceVersions(): Promise<AdviceVersionListDto> {
    const items = await this.advice.listVersions();
    return { items: items.map(toAdviceVersionDto) };
  }

  @Get('advice/versions/:version')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '建议库版本明细（条目 + 食材名）' })
  @ApiOkResponse({ type: AdviceVersionDetailDto })
  async adviceVersion(@Param('version') version: string): Promise<AdviceVersionDetailDto> {
    const detail = await this.advice.getVersion(version);
    return {
      version: detail.version,
      status: detail.status,
      entries: detail.entries.map(toAdviceEntryDto),
    };
  }

  @Post('advice/versions')
  @RequirePermission('system', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '新建建议库版本（draft）' })
  @ApiOkResponse({ type: AdviceVersionDto })
  async createAdviceVersion(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<AdviceVersionDto> {
    const parsed = parseAdviceBody(adviceVersionCreateSchema, body ?? {});
    const created = await this.advice.createVersion(parsed.version, parsed.note);
    await this.auditAdviceWrite(user.userId, req, 'advice.version.create', created.version, null, {
      version: created.version,
    });
    return toAdviceVersionDto(created);
  }

  @Post('advice/entries')
  @RequirePermission('system', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '新建建议条目（食材必须来自白名单；写审计）' })
  @ApiOkResponse({ type: AdviceEntryDto })
  async createAdviceEntry(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<AdviceEntryDto> {
    const parsed = parseAdviceBody(adviceEntryCreateSchema, body ?? {});
    const created = await this.advice.createEntry({
      ...parsed,
      foodCodes: parsed.foodCodes ?? [],
      suitableDimensions: parsed.suitableDimensions ?? [],
      sortOrder: parsed.sortOrder ?? 0,
    });
    await this.auditAdviceWrite(
      user.userId,
      req,
      'advice.entry.create',
      created.id,
      null,
      toAdviceEntryDto(created),
    );
    return toAdviceEntryDto(created);
  }

  @Put('advice/entries/:id')
  @RequirePermission('system', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '修改建议条目（仅 draft 版本；写审计含前后值）' })
  @ApiOkResponse({ type: AdviceEntryUpdateResponseDto })
  async updateAdviceEntry(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<AdviceEntryUpdateResponseDto> {
    const parsed = parseAdviceBody(adviceEntryUpdateSchema, body ?? {});
    const result = await this.advice.updateEntry(id, parsed);
    const before = toAdviceEntryDto(result.before);
    const after = toAdviceEntryDto(result.after);
    await this.auditAdviceWrite(user.userId, req, 'advice.entry.update', id, before, after);
    return { before, after };
  }

  @Post('advice/versions/:version/publish')
  @RequirePermission('system', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '发布建议库版本（计算指纹并冻结）' })
  @ApiOkResponse({ type: AdviceVersionDto })
  async publishAdviceVersion(
    @AuthUser() user: { userId: string },
    @Param('version') version: string,
    @Req() req: AdminRequest,
  ): Promise<AdviceVersionDto> {
    const published = await this.advice.publish(version);
    await this.auditAdviceWrite(user.userId, req, 'advice.version.publish', version, null, {
      version: published.version,
    });
    return toAdviceVersionDto(published);
  }

  private async auditAdviceWrite(
    actorId: string,
    req: AdminRequest,
    action: string,
    resourceId: string,
    before: unknown,
    after: unknown,
  ): Promise<void> {
    const userAgent = req.headers['user-agent'];
    await this.audit.record({
      actorId,
      actorRole: req.adminRole ?? null,
      action,
      resource: 'advice',
      resourceId,
      result: 'success',
      method: req.method ?? 'POST',
      path: req.url ?? '',
      ip: req.ip,
      userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      before,
      after,
    });
  }

  @Put('users/:userId/role')
  @RequirePermission('system', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '指派/变更/撤销后台角色（写审计，含前后值）' })
  @ApiOkResponse({ type: RoleAssignmentResponseDto })
  async setRole(
    @AuthUser() user: { userId: string },
    @Param('userId') targetUserId: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<RoleAssignmentResponseDto> {
    const { role } = parseAdminBody(setRoleBodySchema, body ?? {});
    const before = await this.admin.findAssignment(targetUserId);
    const saved = await this.admin.setRole(targetUserId, role, user.userId);

    const userAgent = req.headers['user-agent'];
    await this.audit.record({
      actorId: user.userId,
      actorRole: req.adminRole ?? null,
      action: 'system.role.assign',
      resource: 'system',
      resourceId: targetUserId,
      result: 'success',
      method: req.method ?? 'PUT',
      path: req.url ?? '',
      ip: req.ip,
      userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      before: { role: before ? before.role : null },
      after: { role: saved ? saved.role : null },
    });

    return { userId: targetUserId, role: saved ? saved.role : null };
  }

  @Get('report-templates')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '报告模板版本列表（含 draft，只读）' })
  @ApiOkResponse({ type: ReportTemplateListDto })
  async reportTemplates(): Promise<ReportTemplateListDto> {
    const items = await this.reports.listTemplates();
    return { items: items.map(toReportTemplateDto) };
  }

  @Get('report-templates/:version')
  @RequirePermission('system', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '报告模板版本明细（版式参数 + 版式指纹）' })
  @ApiOkResponse({ type: ReportTemplateDto })
  async reportTemplate(@Param('version') version: string): Promise<ReportTemplateDto> {
    return toReportTemplateDto(await this.reports.getTemplate(version));
  }

  @Post('report-templates')
  @RequirePermission('system', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '新建报告模板（draft；layout 只允许版式字段）' })
  @ApiOkResponse({ type: ReportTemplateDto })
  async createReportTemplate(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ReportTemplateDto> {
    const parsed = parseReportBody(reportTemplateCreateSchema, body ?? {});
    const created = await this.reports.createTemplate(parsed.version, parsed.layout, parsed.note);
    await this.auditReportWrite(user.userId, req, 'report.template.create', created.version, null, {
      version: created.version,
      checksum: created.checksum,
    });
    return toReportTemplateDto(created);
  }

  @Post('report-templates/:version/publish')
  @RequirePermission('system', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '发布报告模板（计算版式指纹并冻结）' })
  @ApiOkResponse({ type: ReportTemplateDto })
  async publishReportTemplate(
    @AuthUser() user: { userId: string },
    @Param('version') version: string,
    @Req() req: AdminRequest,
  ): Promise<ReportTemplateDto> {
    const published = await this.reports.publishTemplate(version);
    await this.auditReportWrite(user.userId, req, 'report.template.publish', version, null, {
      version: published.version,
      checksum: published.checksum,
    });
    return toReportTemplateDto(published);
  }

  private async auditReportWrite(
    actorId: string,
    req: AdminRequest,
    action: string,
    resourceId: string,
    before: unknown,
    after: unknown,
  ): Promise<void> {
    const userAgent = req.headers['user-agent'];
    await this.audit.record({
      actorId,
      actorRole: req.adminRole ?? null,
      action,
      resource: 'report',
      resourceId,
      result: 'success',
      method: req.method ?? 'POST',
      path: req.url ?? '',
      ip: req.ip,
      userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      before,
      after,
    });
  }
}
