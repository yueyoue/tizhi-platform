import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { CartService, CartView } from './cart.service';
import { CartDto } from './dto/cart.dto';

function toCartDto(view: CartView): CartDto {
  return { items: view.items, summary: view.summary };
}

/**
 * 购物车（T3.3）：加购 → 改量 → 删除 → 清空失效。
 *
 * 全部接口要求登录态，且只操作本人数据；返回体一律是「完整购物车 + 汇总」，
 * 客户端无需本地累加金额（S1：金额只有服务端一个来源）。
 */
@ApiTags('cart')
@Controller('cart')
@UseGuards(AccessTokenGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: '购物车列表（失效条目实时标记，汇总只计有效项）' })
  @ApiOkResponse({ type: CartDto })
  async list(@AuthUser() user: { userId: string }): Promise<CartDto> {
    return toCartDto(await this.cart.list(user.userId));
  }

  @Post('items')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '加入购物车（同 SKU 合并累加；校验在售/启用/库存）' })
  @ApiOkResponse({ type: CartDto })
  async add(@AuthUser() user: { userId: string }, @Body() body: unknown): Promise<CartDto> {
    return toCartDto(await this.cart.add(user.userId, body ?? {}));
  }

  @Put('items/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: '修改数量（1–99，仅本人条目）' })
  @ApiOkResponse({ type: CartDto })
  async updateQuantity(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<CartDto> {
    return toCartDto(await this.cart.updateQuantity(user.userId, id, body ?? {}));
  }

  @Delete('items/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除购物车条目（仅本人条目，他人条目 404）' })
  @ApiOkResponse({ type: CartDto })
  async remove(@AuthUser() user: { userId: string }, @Param('id') id: string): Promise<CartDto> {
    return toCartDto(await this.cart.remove(user.userId, id));
  }

  @Delete('invalid')
  @ApiBearerAuth()
  @ApiOperation({ summary: '一键清理失效条目（下架/停用/无货/库存不足）' })
  @ApiOkResponse({ type: CartDto })
  async removeInvalid(@AuthUser() user: { userId: string }): Promise<CartDto> {
    return toCartDto(await this.cart.removeInvalid(user.userId));
  }
}
