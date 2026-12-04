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
import {
  SettlementListDto,
  SupplierDto,
  SupplyOrderDto,
  SupplyOrderListDto,
  SupplyProductDto,
  SupplyProductListDto,
} from './dto/supply.dto';
import {
  toSettlementDto,
  toSupplyOrderDto,
  toSupplyProductDto,
  toSupplierDto,
} from './supply.mapper';
import { SupplyService } from './supply.service';

type UserRequest = AdminRequest;

function auditCtx(req: UserRequest) {
  const userAgent = req.headers['user-agent'];
  return {
    method: req.method ?? 'GET',
    path: req.url ?? '',
    ip: req.ip,
    userAgent: typeof userAgent === 'string' ? userAgent : undefined,
  };
}

/**
 * 供货商后台（T3.13，需求 §5.2）：只供货，self 数据域按账号绑定的供货商档案隔离。
 * 所有出参不含消费者手机号/收货地址（S7）。
 */
@ApiTags('supplier')
@Controller('supplier')
@UseGuards(AccessTokenGuard, RbacGuard)
export class SupplierController {
  constructor(private readonly supply: SupplyService) {}

  @Get('profile')
  @RequirePermission('supply', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '我的供货商档案' })
  @ApiOkResponse({ type: SupplierDto })
  async profile(@AuthUser() user: { userId: string }, @Req() req: UserRequest) {
    return toSupplierDto(
      await this.supply.profile(user.userId, auditCtx(req), req.adminRole ?? null),
    );
  }

  @Get('products')
  @RequirePermission('supply', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '我的供货商品' })
  @ApiOkResponse({ type: SupplyProductListDto })
  async products(
    @AuthUser() user: { userId: string },
    @Req() req: UserRequest,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const result = await this.supply.listProducts(
      user.userId,
      { limit, offset },
      auditCtx(req),
      req.adminRole ?? null,
    );
    return { items: result.items.map(toSupplyProductDto), total: result.total };
  }

  @Post('products')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('supply', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '提交供货商品（供货价/可供库存/资质）' })
  @ApiOkResponse({ type: SupplyProductDto })
  async createProduct(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: UserRequest,
  ) {
    return toSupplyProductDto(
      await this.supply.createProduct(
        user.userId,
        body ?? {},
        auditCtx(req),
        req.adminRole ?? null,
      ),
    );
  }

  @Get('products/:id')
  @RequirePermission('supply', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '供货商品详情（仅自己的）' })
  @ApiOkResponse({ type: SupplyProductDto })
  async product(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: UserRequest,
  ) {
    return toSupplyProductDto(
      await this.supply.getProduct(user.userId, id, auditCtx(req), req.adminRole ?? null),
    );
  }

  @Get('orders')
  @RequirePermission('supply', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '我的供货单（不含消费者信息）' })
  @ApiOkResponse({ type: SupplyOrderListDto })
  async orders(
    @AuthUser() user: { userId: string },
    @Req() req: UserRequest,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const result = await this.supply.listOrders(
      user.userId,
      { limit, offset },
      auditCtx(req),
      req.adminRole ?? null,
    );
    return { items: result.items.map(toSupplyOrderDto), total: result.total };
  }

  @Get('orders/:id')
  @RequirePermission('supply', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '供货单详情（仅自己的）' })
  @ApiOkResponse({ type: SupplyOrderDto })
  async order(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: UserRequest,
  ) {
    return toSupplyOrderDto(
      await this.supply.getOrder(user.userId, id, auditCtx(req), req.adminRole ?? null),
    );
  }

  @Post('orders/:id/ship')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('supply', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '供货单发货（填承运商与物流单号）' })
  @ApiOkResponse({ type: SupplyOrderDto })
  async ship(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: UserRequest,
  ) {
    return toSupplyOrderDto(
      await this.supply.shipOrder(
        user.userId,
        id,
        body ?? {},
        auditCtx(req),
        req.adminRole ?? null,
      ),
    );
  }

  @Get('settlements')
  @RequirePermission('finance', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '我的结算单（金额服务端汇总）' })
  @ApiOkResponse({ type: SettlementListDto })
  async settlements(@AuthUser() user: { userId: string }, @Req() req: UserRequest) {
    const result = await this.supply.listSettlements(
      user.userId,
      auditCtx(req),
      req.adminRole ?? null,
    );
    return { items: result.items.map(toSettlementDto), total: result.total };
  }
}
