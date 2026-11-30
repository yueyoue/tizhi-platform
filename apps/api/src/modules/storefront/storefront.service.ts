import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import {
  IMAGE_URL_EXPIRY_SECONDS,
  OBJECT_STORAGE,
  ObjectStorage,
} from '../product/storage.service';
import {
  parseStorefrontQuery,
  storefrontListQuerySchema,
  storefrontTagsQuerySchema,
} from './dto/storefront.dto';

type ProductWithStorefrontRelations = Prisma.ProductGetPayload<{
  include: { skus: true; category: true; tagLinks: { include: { tag: true } } };
}>;

/**
 * 前台商品浏览（T3.11-A，需求 §4.3 商城）。
 *
 * - 只暴露在售商品（`status=on_sale`）与启用 SKU；草稿/下架对外一律 404/不出现；
 * - 列表给「可售 SKU 最低/最高价」，避免客户端拿停用 SKU 价格误导用户；
 * - 图片仍是私有桶：对外只给 24h 签名 URL，不收 key（安全验收 S6 口径）；
 * - 公开只读，不要求登录；发布内容由后台商品模块负责合规（S5）。
 */
@Injectable()
export class StorefrontService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
  ) {}

  async listProducts(query: unknown): Promise<{
    items: {
      id: string;
      title: string;
      sellingPoint: string | null;
      minPriceCents: number;
      maxPriceCents: number;
      imageUrl: string | null;
      tags: { id: string; name: string; type: string }[];
      categoryId: string | null;
      categoryName: string | null;
    }[];
    total: number;
  }> {
    const parsed = parseStorefrontQuery(storefrontListQuerySchema, query);
    const where: Prisma.ProductWhereInput = {
      status: 'on_sale',
      // 至少有一个启用 SKU 才可售
      skus: { some: { status: 'enabled' } },
      ...(parsed.categoryId ? { categoryId: parsed.categoryId } : {}),
      ...(parsed.tagId ? { tagLinks: { some: { tagId: parsed.tagId } } } : {}),
      ...(parsed.keyword
        ? {
            OR: [
              { title: { contains: parsed.keyword, mode: 'insensitive' } },
              { sellingPoint: { contains: parsed.keyword, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: parsed.limit,
        skip: parsed.offset,
        include: {
          skus: { where: { status: 'enabled' }, orderBy: { priceCents: 'asc' } },
          category: true,
          tagLinks: { include: { tag: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const items = await Promise.all(
      products.map(async (product) => {
        const prices = product.skus.map((sku) => sku.priceCents);
        const firstKey = product.imageKeys[0];
        return {
          id: product.id,
          title: product.title,
          sellingPoint: product.sellingPoint,
          minPriceCents: prices.length > 0 ? Math.min(...prices) : 0,
          maxPriceCents: prices.length > 0 ? Math.max(...prices) : 0,
          imageUrl: firstKey
            ? await this.storage.presignedGetUrl(firstKey, IMAGE_URL_EXPIRY_SECONDS)
            : null,
          tags: product.tagLinks.map((link) => ({
            id: link.tag.id,
            name: link.tag.name,
            type: link.tag.type,
          })),
          categoryId: product.categoryId,
          categoryName: product.category?.name ?? null,
        };
      }),
    );
    return { items, total };
  }

  async getProduct(id: string): Promise<{
    id: string;
    title: string;
    sellingPoint: string | null;
    detail: string;
    attributes: Record<string, string>;
    images: { url: string }[];
    skus: { id: string; spec: string; priceCents: number; stock: number }[];
    tags: { id: string; name: string; type: string }[];
    categoryId: string | null;
    categoryName: string | null;
  }> {
    const product = (await this.prisma.product.findFirst({
      where: { id, status: 'on_sale' },
      include: {
        skus: { where: { status: 'enabled' }, orderBy: { priceCents: 'asc' } },
        category: true,
        tagLinks: { include: { tag: true } },
      },
    })) as ProductWithStorefrontRelations | null;
    if (!product || product.skus.length === 0) {
      throw new NotFoundException('商品不存在或已下架');
    }

    return {
      id: product.id,
      title: product.title,
      sellingPoint: product.sellingPoint,
      detail: product.detail,
      attributes: (product.attributes as Record<string, string>) ?? {},
      images: await Promise.all(
        product.imageKeys.map(async (key) => ({
          url: await this.storage.presignedGetUrl(key, IMAGE_URL_EXPIRY_SECONDS),
        })),
      ),
      skus: product.skus.map((sku) => ({
        id: sku.id,
        spec: sku.spec,
        priceCents: sku.priceCents,
        stock: sku.stock,
      })),
      tags: product.tagLinks.map((link) => ({
        id: link.tag.id,
        name: link.tag.name,
        type: link.tag.type,
      })),
      categoryId: product.categoryId,
      categoryName: product.category?.name ?? null,
    };
  }

  async listCategories(): Promise<{ id: string; name: string; parentId: string | null }[]> {
    const categories = await this.prisma.productCategory.findMany({
      where: { enabled: true },
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
      select: { id: true, name: true, parentId: true },
    });
    return categories;
  }

  async listTags(query: unknown): Promise<{ id: string; name: string; type: string }[]> {
    const parsed = parseStorefrontQuery(storefrontTagsQuerySchema, query);
    const tags = await this.prisma.productTag.findMany({
      where: { enabled: true, ...(parsed.type ? { type: parsed.type } : {}) },
      orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }, { code: 'asc' }],
      select: { id: true, name: true, type: true },
    });
    return tags;
  }
}
