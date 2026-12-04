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
  SettlementDto,
  SettlementListDto,
  SupplyOrderDto,
  SupplyOrderListDto,
  SupplyProductDto,
  SupplyProductListDto,
} from './dto/supply.dto';
import { toSettlementDto, toSupplyOrderDto, toSupplyProductDto } from './supply.mapper';
import { SupplyService } from './supply.service';

function auditCtx(req: AdminRequest) {
  const userAgent = req.headers['user-agent'];
  return {
    method: req.method ?? 'GET',
    path: req.url ?? '',
    ip: req.ip,
    userAgent: typeof userAgent === 'string' ? userAgent : undefined,
  };
}

/**
 * 平台侧供货管理（T3.13）：审核供货资料、下采购单、确认完成、生成结算单。
 * 权限沿用 §6.2 矩阵：product:write / order:write / finance:write，不扩权。
 */
@ApiTags('admin')
@Controller('admin/supply')
@UseGuards(AccessTokenGuard, RbacGuard)
export class AdminSupplyController {
  constructor(private readonly supply: SupplyService) {}

  @Get('products')
  @RequirePermission('product', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '供货商品列表（平台审核视角）' })
  @ApiOkResponse({ type: SupplyProductListDto })
  async products(@Query('status') status?: string, @Query('limit') limit?: string) {
    const result = await this.supply.adminListProducts({ status, limit });
    return { items: result.items.map(toSupplyProductDto), total: result.total };
  }

  @Post('products/:id/review')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '审核供货商品（approve / reject 需原因）' })
  @ApiOkResponse({ type: SupplyProductDto })
  async review(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    return toSupplyProductDto(
      await this.supply.reviewProduct(id, body ?? {}, auditCtx(req), {
        userId: user.userId,
        role: req.adminRole ?? null,
      }),
    );
  }

  @Post('orders')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('order', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '创建采购供货单（供货价快照，扣可供库存）' })
  @ApiOkResponse({ type: SupplyOrderDto })
  async createOrder(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    return toSupplyOrderDto(
      await this.supply.adminCreateOrder(body ?? {}, auditCtx(req), {
        userId: user.userId,
        role: req.adminRole ?? null,
      }),
    );
  }

  @Get('orders')
  @RequirePermission('order', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '供货单列表' })
  @ApiOkResponse({ type: SupplyOrderListDto })
  async orders(@Query('status') status?: string, @Query('limit') limit?: string) {
    const result = await this.supply.adminListOrders({ status, limit });
    return { items: result.items.map(toSupplyOrderDto), total: result.total };
  }

  @Post('orders/:id/complete')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('order', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '确认供货单完成（仅已发货，进入结算周期）' })
  @ApiOkResponse({ type: SupplyOrderDto })
  async completeOrder(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: AdminRequest,
  ) {
    return toSupplyOrderDto(
      await this.supply.adminCompleteOrder(id, auditCtx(req), {
        userId: user.userId,
        role: req.adminRole ?? null,
      }),
    );
  }

  @Post('settlements')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('finance', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '生成结算单（金额按周期内完成供货单服务端汇总）' })
  @ApiOkResponse({ type: SettlementDto })
  async createSettlement(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    return toSettlementDto(
      await this.supply.adminCreateSettlement(body ?? {}, auditCtx(req), {
        userId: user.userId,
        role: req.adminRole ?? null,
      }),
    );
  }

  @Get('settlements')
  @RequirePermission('finance', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '结算单列表' })
  @ApiOkResponse({ type: SettlementListDto })
  async settlements(@Query('supplierId') supplierId?: string) {
    const result = await this.supply.adminListSettlements({ supplierId });
    return { items: result.items.map(toSettlementDto), total: result.total };
  }
}
