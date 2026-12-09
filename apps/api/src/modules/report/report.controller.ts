import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { HealthConsentGuard } from '../consent/health-consent.guard';
import {
  ReportListDto,
  ReportSnapshotDetailDto,
  toReportDetailDto,
  toReportSnapshotDto,
} from './dto/report.dto';
import { ReportService } from './report.service';

/** 只用到响应对象的 type()；api 未直接依赖 @types/express，避免引入额外类型依赖 */
interface HtmlResponse {
  type(value: string): unknown;
}

// 可导出的 HTML 载体：html = 报告页（导出长图复用同一份 HTML）；card = 分享卡。
// 只识别这两个字面量，未知 format 走 JSON——避免把调用方参数当成关闭标识的开关。

function parsePageParam(raw: string | undefined, name: string, max: number): number | undefined {
  if (raw === undefined || raw === '') {
    return undefined;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new BadRequestException(`${name} 必须是 0–${max} 的整数`);
  }
  return value;
}

/**
 * 报告（T2.6）：生成快照、查看最新/历史报告。
 *
 * 健康数据敏感（§9.1）：报告含判定结论与建议，一律要求登录态 + 健康数据单独同意；
 * 只能访问本人会话与本人快照（他人 404）；快照只读，不能改删。
 */
@ApiTags('report')
@Controller()
export class ReportController {
  constructor(private readonly reports: ReportService) {}

  @Post('assessments/:id/report')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AccessTokenGuard, HealthConsentGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '渲染并落报告快照（会话须已提交；同模板重复请求幂等）' })
  @ApiOkResponse({ type: ReportSnapshotDetailDto })
  async create(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
  ): Promise<ReportSnapshotDetailDto> {
    return toReportDetailDto(await this.reports.createSnapshot(user.userId, id));
  }

  @Get('assessments/:id/report')
  @UseGuards(AccessTokenGuard, HealthConsentGuard)
  @ApiBearerAuth()
  @ApiQuery({
    name: 'format',
    required: false,
    description: 'html = 报告页 HTML（导出长图复用同一份）；card = 分享卡 HTML；AI 标识三处恒在',
  })
  @ApiOperation({ summary: '会话最新报告（默认 JSON；format=html/card 直接给 WebView）' })
  @ApiOkResponse({ type: ReportSnapshotDetailDto })
  async latest(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Query('format') format: string | undefined,
    @Res({ passthrough: true }) res: HtmlResponse,
  ): Promise<ReportSnapshotDetailDto | string> {
    const detail = await this.reports.latest(user.userId, id);
    if (format === 'html' || format === 'card') {
      res.type('text/html; charset=utf-8');
      return format === 'card' ? this.reports.shareCardOf(detail) : detail.html;
    }
    return toReportDetailDto(detail);
  }

  @Get('reports')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiQuery({ name: 'limit', required: false, description: '默认 20，最大 100' })
  @ApiQuery({ name: 'offset', required: false, description: '默认 0' })
  @ApiOperation({ summary: '本人历史报告列表（只返回元信息，不含 HTML）' })
  @ApiOkResponse({ type: ReportListDto })
  async list(
    @AuthUser() user: { userId: string },
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ReportListDto> {
    const take = parsePageParam(limit, 'limit', 100);
    const skip = parsePageParam(offset, 'offset', 100_000);
    const { items, total } = await this.reports.list(user.userId, take, skip);
    return { items: items.map(toReportSnapshotDto), total };
  }

  @Get('reports/:snapshotId')
  @UseGuards(AccessTokenGuard, HealthConsentGuard)
  @ApiBearerAuth()
  @ApiQuery({
    name: 'format',
    required: false,
    description: 'html = 报告页 HTML（导出长图复用同一份）；card = 分享卡 HTML；AI 标识三处恒在',
  })
  @ApiOperation({ summary: '单条报告快照（本人；历史快照只读）' })
  @ApiOkResponse({ type: ReportSnapshotDetailDto })
  async detail(
    @AuthUser() user: { userId: string },
    @Param('snapshotId') snapshotId: string,
    @Query('format') format: string | undefined,
    @Res({ passthrough: true }) res: HtmlResponse,
  ): Promise<ReportSnapshotDetailDto | string> {
    const detail = await this.reports.getById(user.userId, snapshotId);
    if (format === 'html' || format === 'card') {
      res.type('text/html; charset=utf-8');
      return format === 'card' ? this.reports.shareCardOf(detail) : detail.html;
    }
    return toReportDetailDto(detail);
  }
}
