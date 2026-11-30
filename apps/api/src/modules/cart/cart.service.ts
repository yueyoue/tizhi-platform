import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import {
  CART_MAX_QUANTITY,
  cartAddSchema,
  cartQuantitySchema,
  parseCartBody,
} from './dto/cart.dto';

export interface CartItemView {
  id: string;
  skuId: string;
  productId: string;
  productTitle: string;
  spec: string;
  priceCents: number;
  quantity: number;
  stock: number;
  valid: boolean;
  invalidReason: string | null;
}

export interface CartView {
  items: CartItemView[];
  summary: {
    itemCount: number;
    totalQuantity: number;
    totalAmountCents: number;
    invalidCount: number;
  };
}

type CartRow = Prisma.CartItemGetPayload<{
  include: { sku: { include: { product: true } } };
}>;

/**
 * 购物车（T3.3，需求 §4.3.1）：单商户自营，无店铺分组、无拆单。
 *
 * 三条口径：
 * - 失效是「读时判定」而不是落库标记：商品下架 / SKU 停用 / 库存不足在返回时实时计算，
 *   状态恢复后条目自动回到有效（验收「下架商品自动标记失效」，且不静默删除用户条目）；
 * - 金额一律取 SKU 的 priceCents，请求体里的价格字段不参与任何计算（安全验收 S1）；
 * - 所有读写都带 userId 作用域，他人条目按 404 处理（不泄露存在性）。
 */
@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<CartView> {
    const rows = await this.prisma.cartItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { sku: { include: { product: true } } },
    });
    const items = rows.map((row) => toView(row));
    const valid = items.filter((item) => item.valid);
    return {
      items,
      summary: {
        itemCount: items.length,
        totalQuantity: valid.reduce((sum, item) => sum + item.quantity, 0),
        totalAmountCents: valid.reduce((sum, item) => sum + item.priceCents * item.quantity, 0),
        invalidCount: items.length - valid.length,
      },
    };
  }

  async add(userId: string, body: unknown): Promise<CartView> {
    const parsed = parseCartBody(cartAddSchema, body);
    const sku = await this.prisma.productSku.findUnique({
      where: { id: parsed.skuId },
      include: { product: true },
    });
    if (!sku) {
      throw new NotFoundException('SKU 不存在');
    }
    if (sku.product.status !== 'on_sale') {
      throw new ConflictException('商品未上架，无法加入购物车');
    }
    if (sku.status !== 'enabled') {
      throw new ConflictException('该规格已停用');
    }
    if (sku.stock <= 0) {
      throw new ConflictException('该规格暂时无货');
    }

    const existing = await this.prisma.cartItem.findUnique({
      where: { userId_skuId: { userId, skuId: parsed.skuId } },
    });
    const quantity = (existing?.quantity ?? 0) + parsed.quantity;
    if (quantity > sku.stock) {
      throw new BadRequestException(`库存不足，最多可购 ${sku.stock} 件`);
    }
    if (quantity > CART_MAX_QUANTITY) {
      throw new BadRequestException(`单件商品最多 ${CART_MAX_QUANTITY} 件`);
    }

    if (existing) {
      await this.prisma.cartItem.update({ where: { id: existing.id }, data: { quantity } });
    } else {
      await this.prisma.cartItem.create({ data: { userId, skuId: parsed.skuId, quantity } });
    }
    return this.list(userId);
  }

  async updateQuantity(userId: string, itemId: string, body: unknown): Promise<CartView> {
    const parsed = parseCartBody(cartQuantitySchema, body);
    const item = await this.prisma.cartItem.findFirst({ where: { id: itemId, userId } });
    if (!item) {
      throw new NotFoundException('购物车条目不存在');
    }
    await this.prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity: parsed.quantity },
    });
    return this.list(userId);
  }

  async remove(userId: string, itemId: string): Promise<CartView> {
    const item = await this.prisma.cartItem.findFirst({ where: { id: itemId, userId } });
    if (!item) {
      throw new NotFoundException('购物车条目不存在');
    }
    await this.prisma.cartItem.delete({ where: { id: item.id } });
    return this.list(userId);
  }

  /** 清理失效项：只删本人且当前判定失效的条目；有效条目一条不动 */
  async removeInvalid(userId: string): Promise<CartView> {
    const { items } = await this.list(userId);
    const ids = items.filter((item) => !item.valid).map((item) => item.id);
    if (ids.length > 0) {
      await this.prisma.cartItem.deleteMany({ where: { id: { in: ids }, userId } });
    }
    return this.list(userId);
  }
}

function toView(row: CartRow): CartItemView {
  const product = row.sku.product;
  let invalidReason: string | null = null;
  if (product.status !== 'on_sale') {
    invalidReason = 'product_not_on_sale';
  } else if (row.sku.status !== 'enabled') {
    invalidReason = 'sku_disabled';
  } else if (row.sku.stock <= 0) {
    invalidReason = 'out_of_stock';
  } else if (row.sku.stock < row.quantity) {
    invalidReason = 'insufficient_stock';
  }
  return {
    id: row.id,
    skuId: row.skuId,
    productId: product.id,
    productTitle: product.title,
    spec: row.sku.spec,
    priceCents: row.sku.priceCents,
    quantity: row.quantity,
    stock: row.sku.stock,
    valid: invalidReason === null,
    invalidReason,
  };
}
