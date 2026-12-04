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
import { OrderDto, OrderListDto } from './dto/order.dto';
import { toOrderDto } from './order.mapper';
import { OrderService } from './order.service';

/**
 * 后台订单状态流转（T3.4，需求 §5.1 订单管理的基础能力）。
 *
 * 只暴露「状态流转」一个动作：白名单统一由 order-state.ts 判定，
 * 非法跳转 409 并留痕；支付回调（T3.5）、发货（T3.7）、后台页面（T3.12）都复用它。
 */
@ApiTags('admin')
@Controller('admin/orders')
@UseGuards(AccessTokenGuard, RbacGuard)
export class AdminOrderController {
  constructor(private readonly orders: OrderService) {}

  @Get()
  @RequirePermission('order', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '后台订单列表（状态/订单号/收货人检索 + 分页）' })
  @ApiOkResponse({ type: OrderListDto })
  async list(
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<OrderListDto> {
    const result = await this.orders.adminList({ status, keyword, limit, offset });
    return {
      items: result.items.map((order) => toOrderDto(order)),
      total: result.total,
    };
  }

  @Get(':id')
  @RequirePermission('order', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '后台订单详情（条目快照/金额/收货快照）' })
  @ApiOkResponse({ type: OrderDto })
  async detail(@Param('id') id: string): Promise<OrderDto> {
    return toOrderDto(await this.orders.adminGet(id));
  }

  @Post(':id/status')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('order', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '订单状态流转（白名单校验；非法跳转 409）' })
  @ApiOkResponse({ type: OrderDto })
  async transition(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<OrderDto> {
    const userAgent = req.headers['user-agent'];
    const order = await this.orders.adminTransition(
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
    return toOrderDto(order);
  }
}
