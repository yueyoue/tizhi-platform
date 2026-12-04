import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { ReviewDto, ReviewListDto } from './dto/review.dto';
import { toReviewDto } from './review.mapper';
import { AdminReviewQuery, ReviewService } from './review.service';

/** 后台评价管理（T3.10）：运营/客服在 order 权限域内查看、回复、隐藏。 */
@ApiTags('admin')
@Controller('admin/reviews')
@UseGuards(AccessTokenGuard, RbacGuard)
export class AdminReviewController {
  constructor(private readonly reviews: ReviewService) {}

  @Get()
  @RequirePermission('order', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '评价列表（按商品/用户/隐藏状态筛选）' })
  @ApiOkResponse({ type: ReviewListDto })
  async list(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('hidden') hidden?: string,
    @Query('productId') productId?: string,
    @Query('userId') userId?: string,
  ): Promise<ReviewListDto> {
    const query: AdminReviewQuery = { limit, offset, hidden, productId, userId };
    const result = await this.reviews.listForAdmin(query);
    return {
      items: result.items.map((review) => toReviewDto(review, true)),
      total: result.total,
    };
  }

  @Post(':id/reply')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('order', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '商家回复（过合规引擎；命中即拒）' })
  @ApiOkResponse({ type: ReviewDto })
  async reply(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ReviewDto> {
    const userAgent = req.headers['user-agent'];
    return toReviewDto(
      await this.reviews.reply(
        id,
        user.userId,
        body ?? {},
        {
          method: req.method ?? 'POST',
          path: req.url ?? '',
          ip: req.ip,
          userAgent: typeof userAgent === 'string' ? userAgent : undefined,
        },
        req.adminRole ?? null,
      ),
    );
  }

  @Post(':id/hidden')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('order', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '隐藏/恢复评价（前台列表只展示未隐藏）' })
  @ApiOkResponse({ type: ReviewDto })
  async setHidden(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ReviewDto> {
    const userAgent = req.headers['user-agent'];
    return toReviewDto(
      await this.reviews.setHidden(
        id,
        user.userId,
        body ?? {},
        {
          method: req.method ?? 'POST',
          path: req.url ?? '',
          ip: req.ip,
          userAgent: typeof userAgent === 'string' ? userAgent : undefined,
        },
        req.adminRole ?? null,
      ),
    );
  }
}
