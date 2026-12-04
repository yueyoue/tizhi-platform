import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AuditContext } from '../admin/audit.service';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { ReviewDto, ReviewListDto } from './dto/review.dto';
import { toReviewDto } from './review.mapper';
import { ReviewQuery, ReviewService } from './review.service';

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

/** 用户端评价：登录后提交，前台公开只读列表（只含未隐藏评价）。 */
@ApiTags('reviews')
@Controller('reviews')
export class ReviewController {
  constructor(private readonly reviews: ReviewService) {}

  @Post()
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '提交商品评价（购买校验 + 合规词库校验；一单一商品一评）' })
  @ApiCreatedResponse({ type: ReviewDto })
  async create(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: UserRequest,
  ): Promise<ReviewDto> {
    return toReviewDto(await this.reviews.create(user.userId, body ?? {}, auditCtx(req)));
  }
}

@ApiTags('products')
@Controller('products')
export class ProductReviewController {
  constructor(private readonly reviews: ReviewService) {}

  @Get(':id/reviews')
  @ApiOperation({ summary: '商品评价列表（公开；未隐藏，含商家回复）' })
  @ApiOkResponse({ type: ReviewListDto })
  async list(
    @Param('id') id: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ReviewListDto> {
    const query: ReviewQuery = { limit, offset };
    const result = await this.reviews.listForProduct(id, query);
    return {
      items: result.items.map((review) => toReviewDto(review)),
      total: result.total,
    };
  }
}
