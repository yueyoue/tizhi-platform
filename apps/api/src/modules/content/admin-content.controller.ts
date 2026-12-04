import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import {
  ContentDto,
  ContentListDto,
  ContentVersionListDto,
  FeatureSwitchListDto,
} from './dto/content.dto';
import { toContentDto, toSwitchDto, toVersionDto } from './content.mapper';
import { ContentService } from './content.service';

function auditCtx(req: AdminRequest) {
  const userAgent = req.headers['user-agent'];
  return {
    method: req.method ?? 'GET',
    path: req.url ?? '',
    ip: req.ip,
    userAgent: typeof userAgent === 'string' ? userAgent : undefined,
  };
}

/** 后台内容流（T4.1）：撰写/提交/复核/发布分权，版本留痕可查 */
@ApiTags('admin')
@Controller('admin/contents')
@UseGuards(AccessTokenGuard, RbacGuard)
export class AdminContentController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @RequirePermission('content', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '内容列表（后台，按状态/栏目筛选）' })
  @ApiOkResponse({ type: ContentListDto })
  async list(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ContentListDto> {
    const result = await this.content.listForAdmin({ status, category, limit, offset });
    return { items: result.items.map(toContentDto), total: result.total };
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @RequirePermission('content', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '撰写内容（标题/摘要/正文过合规预检）' })
  @ApiOkResponse({ type: ContentDto })
  async create(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ContentDto> {
    return toContentDto(
      await this.content.create(user.userId, body ?? {}, auditCtx(req), req.adminRole ?? null),
    );
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('content', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '提交复核' })
  @ApiOkResponse({ type: ContentDto })
  async submit(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: AdminRequest,
  ): Promise<ContentDto> {
    return toContentDto(
      await this.content.submit(id, user.userId, auditCtx(req), req.adminRole ?? null),
    );
  }

  @Post(':id/review')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('content', 'review')
  @ApiBearerAuth()
  @ApiOperation({ summary: '人工复核（approve 标记审核人；reject 需原因）' })
  @ApiOkResponse({ type: ContentDto })
  async review(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ContentDto> {
    return toContentDto(
      await this.content.review(id, user.userId, body ?? {}, auditCtx(req), req.adminRole ?? null),
    );
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('content', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '发布（仅已复核内容；版本号递增并留痕）' })
  @ApiOkResponse({ type: ContentDto })
  async publish(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: AdminRequest,
  ): Promise<ContentDto> {
    return toContentDto(
      await this.content.publish(id, user.userId, auditCtx(req), req.adminRole ?? null),
    );
  }

  @Get(':id/versions')
  @RequirePermission('content', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '版本留痕（作者/审核人/时间）' })
  @ApiOkResponse({ type: ContentVersionListDto })
  async versions(@Param('id') id: string): Promise<ContentVersionListDto> {
    const result = await this.content.versions(id);
    return { items: result.items.map(toVersionDto), total: result.total };
  }

  @Post(':id/products')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('content', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '挂相关商品（仅食材科普内容；卡片只给名/规格/价）' })
  async attachProduct(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: { productId?: string },
    @Req() req: AdminRequest,
  ): Promise<{ attached: true }> {
    await this.content.attachProduct(id, body?.productId ?? '', auditCtx(req), {
      userId: user.userId,
      role: req.adminRole ?? null,
    });
    return { attached: true };
  }
}

/** 四模式开关（T4.4）：content:config 可改，可全部关闭 */
@ApiTags('admin')
@Controller('admin/feature-switches')
@UseGuards(AccessTokenGuard, RbacGuard)
export class AdminFeatureSwitchController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @RequirePermission('content', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '四模式开关状态' })
  @ApiOkResponse({ type: FeatureSwitchListDto })
  async list() {
    return { items: (await this.content.listSwitches()).map(toSwitchDto) };
  }

  @Put(':key')
  @RequirePermission('content', 'config')
  @ApiBearerAuth()
  @ApiOperation({ summary: '切换单个模式开关' })
  async update(
    @AuthUser() user: { userId: string },
    @Param('key') key: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    return toSwitchDto(
      await this.content.setSwitch(key, body ?? {}, auditCtx(req), {
        userId: user.userId,
        role: req.adminRole ?? null,
      }),
    );
  }
}
