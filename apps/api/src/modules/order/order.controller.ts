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
import { OrderDto, OrderListDto, OrderPreviewDto } from './dto/order.dto';
import { toOrderDto } from './order.mapper';
import { OrderService } from './order.service';

/** 用户端请求：只为审计取方法/路径/IP/UA，不依赖 express 类型 */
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
 * 订单（T3.4）：结算预览 → 下单 → 列表/详情 → 取消（待支付）→ 确认收货（已发货）。
 *
 * 全部要求登录态且只操作本人订单；越权读/写返回 403 并写 denied 审计（S4）。
 * 金额、库存、状态流转全部由服务端单控（S1/S3）。
 */
@ApiTags('orders')
@Controller('orders')
@UseGuards(AccessTokenGuard)
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '结算预览（items 省略则取购物车；金额服务端计算，S1）' })
  @ApiOkResponse({ type: OrderPreviewDto })
  async preview(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
  ): Promise<OrderPreviewDto> {
    const view = await this.orders.preview(user.userId, body ?? {});
    return { seller: view.seller, items: view.items, totalAmountCents: view.totalAmountCents };
  }

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: '下单（服务端重算金额、事务扣库存、幂等键防重复下单）' })
  @ApiCreatedResponse({ type: OrderDto })
  async create(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: UserRequest,
  ): Promise<OrderDto> {
    const order = await this.orders.create(user.userId, body ?? {}, auditCtx(req));
    return toOrderDto(order);
  }

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: '本人订单列表（按状态过滤、分页）' })
  @ApiOkResponse({ type: OrderListDto })
  async list(@AuthUser() user: { userId: string }, @Query() query: unknown): Promise<OrderListDto> {
    const { items, total } = await this.orders.list(user.userId, query ?? {});
    return { items: items.map((order) => toOrderDto(order)), total };
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: '订单详情（仅本人；他人订单 403 且写审计）' })
  @ApiOkResponse({ type: OrderDto })
  async detail(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: UserRequest,
  ): Promise<OrderDto> {
    const order = await this.orders.get(user.userId, id, auditCtx(req));
    return toOrderDto(order);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '取消订单（仅待支付；取消回补库存）' })
  @ApiOkResponse({ type: OrderDto })
  async cancel(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: UserRequest,
  ): Promise<OrderDto> {
    const order = await this.orders.cancel(user.userId, id, auditCtx(req));
    return toOrderDto(order);
  }

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '确认收货（仅已发货 → 已完成）' })
  @ApiOkResponse({ type: OrderDto })
  async confirm(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: UserRequest,
  ): Promise<OrderDto> {
    const order = await this.orders.confirmReceipt(user.userId, id, auditCtx(req));
    return toOrderDto(order);
  }
}
