import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { productTaxonomySchema } from '../catalog/dto/catalog.dto';
import { ComplianceService } from '../compliance/compliance.service';
import {
  PRODUCT_ATTRIBUTE_KEYS,
  parseProductBody,
  productCreateSchema,
  productImageUploadSchema,
  productListQuerySchema,
  productUpdateSchema,
  skuCreateSchema,
  skuUpdateSchema,
} from './dto/product.dto';
import {
  IMAGE_URL_EXPIRY_SECONDS,
  OBJECT_STORAGE,
  ObjectStorage,
  buildProductImageKey,
  validateImageUpload,
} from './storage.service';

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: { skus: true; category: true; tagLinks: { include: { tag: true } } };
}>;

export interface ActorInfo {
  actorId: string | null;
}

/**
 * 商品与 SKU（T3.1，需求 §4.3 平台自营）。
 *
 * 安全验收（DEV_PROGRESS P3 商城安全验收清单）：
 * - S5：标题/卖点/详情/规格/属性值写入即过合规引擎（命中即拒 + 留痕）；
 * - S6：图片上传魔数校验 + 5MB 上限 + 私有桶签名 URL；
 * - S1：价格整数「分」，以后端为准（本层是唯一写入口）；
 * - SKU 组合唯一性由数据库联合唯一约束兜底（productId + spec）。
 */
@Injectable()
export class ProductService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly compliance: ComplianceService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
  ) {}

  async list(query: unknown): Promise<{ items: ProductWithRelations[]; total: number }> {
    const parsed = parseProductBody(productListQuerySchema, query);
    const where: Prisma.ProductWhereInput = {
      ...(parsed.status ? { status: parsed.status } : {}),
      ...(parsed.keyword
        ? {
            OR: [
              { title: { contains: parsed.keyword, mode: 'insensitive' } },
              { code: { contains: parsed.keyword, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: parsed.limit,
        skip: parsed.offset,
        include: {
          skus: { orderBy: { createdAt: 'asc' } },
          category: true,
          tagLinks: { include: { tag: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items, total };
  }

  async get(id: string): Promise<ProductWithRelations> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        skus: { orderBy: { createdAt: 'asc' } },
        category: true,
        tagLinks: { include: { tag: true } },
      },
    });
    if (!product) {
      throw new NotFoundException('商品不存在');
    }
    return product;
  }

  async create(body: unknown, actor: ActorInfo): Promise<ProductWithRelations> {
    const parsed = parseProductBody(productCreateSchema, body);
    await this.checkCompliance(
      parsed.title,
      parsed.sellingPoint,
      parsed.detail,
      parsed.attributes,
      actor,
    );

    const exists = await this.prisma.product.findUnique({ where: { code: parsed.code } });
    if (exists) {
      throw new ConflictException('货号已存在');
    }
    return this.prisma.product.create({
      data: {
        code: parsed.code,
        title: parsed.title,
        sellingPoint: parsed.sellingPoint ?? null,
        detail: parsed.detail,
        attributes: parsed.attributes,
      },
      include: {
        skus: true,
        category: true,
        tagLinks: { include: { tag: true } },
      },
    });
  }

  async update(id: string, body: unknown, actor: ActorInfo): Promise<ProductWithRelations> {
    const parsed = parseProductBody(productUpdateSchema, body);
    const before = await this.get(id);

    if (parsed.status === 'on_sale') {
      await this.assertHasEnabledSku(id);
    }
    await this.checkCompliance(
      parsed.title ?? before.title,
      parsed.sellingPoint !== undefined ? parsed.sellingPoint : before.sellingPoint,
      parsed.detail ?? before.detail,
      parsed.attributes ?? (before.attributes as Record<string, string>),
      actor,
      id,
    );

    return this.prisma.product.update({
      where: { id },
      data: {
        ...(parsed.code !== undefined ? { code: parsed.code } : {}),
        ...(parsed.title !== undefined ? { title: parsed.title } : {}),
        ...(parsed.sellingPoint !== undefined ? { sellingPoint: parsed.sellingPoint } : {}),
        ...(parsed.detail !== undefined ? { detail: parsed.detail } : {}),
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.attributes !== undefined ? { attributes: parsed.attributes } : {}),
      },
      include: {
        skus: { orderBy: { createdAt: 'asc' } },
        category: true,
        tagLinks: { include: { tag: true } },
      },
    });
  }

  async remove(id: string): Promise<ProductWithRelations> {
    const before = await this.get(id);
    if (before.status === 'on_sale') {
      throw new ConflictException('在售商品需先下架再删除');
    }
    const deleted = await this.prisma.product.delete({
      where: { id },
      include: {
        skus: true,
        category: true,
        tagLinks: { include: { tag: true } },
      },
    });
    // 尽力清理对象存储（失败不影响主流程；key 留存可人工清理）
    for (const key of deleted.imageKeys) {
      await this.storage.removeObject(key).catch(() => undefined);
    }
    return deleted;
  }

  /**
   * 商品挂分类与标签（T3.2）：分类传 null 表示取消，标签整体替换（先清后建，事务内完成）。
   * 标签名称的合规在标签库写入时已校验，这里只校验存在性与去重。
   */
  async setTaxonomy(productId: string, body: unknown): Promise<ProductWithRelations> {
    const parsed = parseProductBody(productTaxonomySchema, body);
    await this.get(productId);

    if (parsed.categoryId) {
      const category = await this.prisma.productCategory.findUnique({
        where: { id: parsed.categoryId },
      });
      if (!category) {
        throw new BadRequestException('分类不存在');
      }
    }

    const tagIds = parsed.tagIds === undefined ? null : [...new Set(parsed.tagIds)];
    if (tagIds && tagIds.length > 0) {
      const found = await this.prisma.productTag.findMany({
        where: { id: { in: tagIds } },
        select: { id: true },
      });
      if (found.length !== tagIds.length) {
        const missing = tagIds.filter((id) => !found.some((row) => row.id === id));
        throw new BadRequestException(`标签不存在：${missing.join('、')}`);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      if (parsed.categoryId !== undefined) {
        await tx.product.update({
          where: { id: productId },
          data: { categoryId: parsed.categoryId },
        });
      }
      if (tagIds) {
        await tx.productTagLink.deleteMany({ where: { productId } });
        if (tagIds.length > 0) {
          await tx.productTagLink.createMany({
            data: tagIds.map((tagId) => ({ productId, tagId })),
            skipDuplicates: true,
          });
        }
      }
    });
    return this.get(productId);
  }

  async createSku(productId: string, body: unknown): Promise<ProductWithRelations> {
    await this.get(productId);
    const parsed = parseProductBody(skuCreateSchema, body);
    await this.checkText(parsed.spec, 'product_tag', 'spec', productId);
    try {
      await this.prisma.productSku.create({
        data: {
          productId,
          spec: parsed.spec,
          priceCents: parsed.priceCents,
          costCents: parsed.costCents ?? null,
          stock: parsed.stock,
          status: parsed.status,
        },
      });
    } catch (error) {
      throw uniqueViolation(error, 'SKU 规格组合已存在');
    }
    return this.get(productId);
  }

  async updateSku(productId: string, skuId: string, body: unknown): Promise<ProductWithRelations> {
    await this.get(productId);
    const sku = await this.prisma.productSku.findFirst({ where: { id: skuId, productId } });
    if (!sku) {
      throw new NotFoundException('SKU 不存在');
    }
    const parsed = parseProductBody(skuUpdateSchema, body);
    if (parsed.spec !== undefined) {
      await this.checkText(parsed.spec, 'product_tag', 'spec', productId);
    }
    try {
      await this.prisma.productSku.update({
        where: { id: skuId },
        data: {
          ...(parsed.spec !== undefined ? { spec: parsed.spec } : {}),
          ...(parsed.priceCents !== undefined ? { priceCents: parsed.priceCents } : {}),
          ...(parsed.costCents !== undefined ? { costCents: parsed.costCents } : {}),
          ...(parsed.stock !== undefined ? { stock: parsed.stock } : {}),
          ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        },
      });
    } catch (error) {
      throw uniqueViolation(error, 'SKU 规格组合已存在');
    }
    return this.get(productId);
  }

  async removeSku(productId: string, skuId: string): Promise<ProductWithRelations> {
    await this.get(productId);
    const sku = await this.prisma.productSku.findFirst({ where: { id: skuId, productId } });
    if (!sku) {
      throw new NotFoundException('SKU 不存在');
    }
    await this.prisma.productSku.delete({ where: { id: skuId } });
    return this.get(productId);
  }

  async addImage(productId: string, body: unknown): Promise<ProductWithRelations> {
    const product = await this.get(productId);
    const parsed = parseProductBody(productImageUploadSchema, body);

    let content: Buffer;
    try {
      content = Buffer.from(parsed.dataBase64, 'base64');
    } catch {
      throw new BadRequestException('dataBase64 不是合法的 Base64');
    }
    const valid = validateImageUpload(parsed.contentType, content);
    if ('error' in valid) {
      throw new BadRequestException(valid.error);
    }

    const key = buildProductImageKey(productId, valid.ext);
    await this.storage.putObject(key, content, parsed.contentType);
    await this.prisma.product.update({
      where: { id: productId },
      data: { imageKeys: [...product.imageKeys, key] },
    });
    return this.get(productId);
  }

  async removeImage(productId: string, key: string): Promise<ProductWithRelations> {
    const product = await this.get(productId);
    if (!product.imageKeys.includes(key)) {
      throw new NotFoundException('图片不存在');
    }
    await this.prisma.product.update({
      where: { id: productId },
      data: { imageKeys: product.imageKeys.filter((item) => item !== key) },
    });
    await this.storage.removeObject(key).catch(() => undefined);
    return this.get(productId);
  }

  /** 图片签名 URL 列表（安全验收 S6：私有桶，只出签名 URL） */
  async signedImages(keys: string[]): Promise<{ key: string; url: string }[]> {
    return Promise.all(
      keys.map(async (key) => ({
        key,
        url: await this.storage.presignedGetUrl(key, IMAGE_URL_EXPIRY_SECONDS),
      })),
    );
  }

  private async assertHasEnabledSku(productId: string): Promise<void> {
    const enabled = await this.prisma.productSku.count({
      where: { productId, status: 'enabled' },
    });
    if (enabled === 0) {
      throw new BadRequestException('上架前至少需要一个启用状态的 SKU');
    }
  }

  /** S5：商品六位置文案写入即过合规引擎；命中即拒（拦截详情见响应 message） */
  private async checkCompliance(
    title: string,
    sellingPoint: string | null | undefined,
    detail: string | null | undefined,
    attributes: Record<string, string>,
    actor: ActorInfo,
    productId?: string,
  ): Promise<void> {
    await this.checkText(title, 'product_title', 'title', productId, actor);
    if (sellingPoint) {
      await this.checkText(sellingPoint, 'product_selling_point', 'sellingPoint', productId, actor);
    }
    if (detail && detail.trim().length > 0) {
      await this.checkText(detail, 'product_detail', 'detail', productId, actor);
    }
    for (const key of PRODUCT_ATTRIBUTE_KEYS) {
      const value = attributes[key];
      if (value) {
        await this.checkText(value, 'product_tag', `attributes.${key}`, productId, actor);
      }
    }
  }

  private async checkText(
    text: string,
    scene: 'product_title' | 'product_selling_point' | 'product_detail' | 'product_tag',
    field: string,
    productId?: string,
    actor?: ActorInfo,
  ): Promise<void> {
    const result = await this.compliance.check({
      scene,
      text,
      field,
      subjectType: 'product',
      subjectId: productId,
      actorId: actor?.actorId ?? undefined,
    });
    if (result.verdict === 'block') {
      const terms = result.hits.map((hit) => `${hit.term}（${hit.ruleName}）`).join('、');
      throw new BadRequestException(`文案未通过合规校验（${field}）：命中 ${terms}`);
    }
  }
}

function uniqueViolation(error: unknown, message: string): Error {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    return new ConflictException(message);
  }
  return error as Error;
}
