import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { OrderDto } from './dto/order.dto';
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
