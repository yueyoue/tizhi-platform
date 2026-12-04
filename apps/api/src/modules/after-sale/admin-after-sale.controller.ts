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
import { AfterSaleService } from './after-sale.service';
import { toAfterSaleDto } from './after-sale.mapper';
import { AfterSaleDto, AfterSaleListDto } from './dto/after-sale.dto';

/**
 * 后台售后审核（T3.8）：`order:write` + 审计。
 * 通过 → 调退款通道并回滚库存（退货退款）/ 拒绝 → 回退订单原状态。
 */
@ApiTags('admin')
@Controller('admin/after-sales')
@UseGuards(AccessTokenGuard, RbacGuard)
export class AdminAfterSaleController {
  constructor(private readonly afterSales: AfterSaleService) {}

  @Get()
  @RequirePermission('order', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '后台售后列表（状态/类型筛选 + 分页）' })
  @ApiOkResponse({ type: AfterSaleListDto })
  async list(
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('orderId') orderId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<AfterSaleListDto> {
    const result = await this.afterSales.listForAdmin({ status, type, orderId, limit, offset });
    return {
      items: result.items.map((item) => toAfterSaleDto(item)),
      total: result.total,
    };
  }

  @Post(':id/review')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('order', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '审核售后（approve 触发退款；reject 需填原因并回退订单状态）' })
  @ApiOkResponse({ type: AfterSaleDto })
  async review(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<AfterSaleDto> {
    const userAgent = req.headers['user-agent'];
    const updated = await this.afterSales.review(
      id,
      body ?? {},
      {
        method: req.method ?? 'POST',
        path: req.url ?? '',
        ip: req.ip,
        userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      },
      { userId: user.userId, role: req.adminRole ?? null },
    );
    return toAfterSaleDto(updated);
  }
}
