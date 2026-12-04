import { Body, Controller, Get, Headers, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AuditContext } from '../admin/audit.service';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { RecommendationDto } from './dto/content.dto';
import { ContentService } from './content.service';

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

/**
 * 推荐位与埋点（T4.3/T4.4，需求 §4.5）。
 * 话术统一「猜你喜欢」；推荐依据仅浏览/购买行为与客观品类，不用体质标签做功效关联。
 */
@ApiTags('recommendations')
@Controller('recommendations')
@UseGuards(AccessTokenGuard)
export class RecommendController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: '推荐位（home/report/content；四模式独立开关可全关）' })
  @ApiOkResponse({ type: RecommendationDto })
  async get(
    @AuthUser() user: { userId: string },
    @Query('scene') scene: string,
    @Query('contentId') contentId?: string,
  ): Promise<RecommendationDto> {
    return this.content.recommend(scene, contentId, user.userId);
  }
}

@ApiTags('events')
@Controller('events')
@UseGuards(AccessTokenGuard)
export class EventsController {
  constructor(private readonly content: ContentService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: '记录浏览/点击/下单埋点（不含健康数据）' })
  async track(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Headers('x-client') clientType: string | undefined,
    @Req() req: UserRequest,
  ): Promise<{ recorded: true }> {
    await this.content.track(user.userId, body ?? {}, clientType ?? 'android', auditCtx(req), null);
    return { recorded: true };
  }
}
