import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { ComplianceService } from '../compliance/compliance.service';
import {
  categoryCreateSchema,
  categoryUpdateSchema,
  parseCatalogBody,
  tagCreateSchema,
  tagListQuerySchema,
  tagUpdateSchema,
} from './dto/catalog.dto';

/**
 * 分类与客观属性标签（T3.2，需求 §4.5 / §5.1）。
 *
 * 三条硬约束：
 * - S5：分类名与标签名写入即过合规引擎 `product_tag` 场景，「祛湿/健脾/补气…」等功效词命中即拒（A4）；
 * - 标签类型只能落在 7 类枚举（品类/成分/规格/工艺/口味/食用场景/适用年龄段），不存在自由类型；
 * - 标签由平台运营维护，接口只有 `product:read` / `product:write` 权限位，供货商角色无写入口。
 */
@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly compliance: ComplianceService,
  ) {}

  // ---------- 分类 ----------

  listCategories() {
    return this.prisma.productCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    });
  }

  async createCategory(body: unknown, actorId: string) {
    const parsed = parseCatalogBody(categoryCreateSchema, body);
    await this.checkText(parsed.name, '分类名称', 'product_category', undefined, actorId);
    if (parsed.parentId) {
      await this.requireCategory(parsed.parentId);
    }
    try {
      return await this.prisma.productCategory.create({
        data: {
          code: parsed.code,
          name: parsed.name,
          parentId: parsed.parentId ?? null,
          sortOrder: parsed.sortOrder,
          enabled: parsed.enabled,
        },
      });
    } catch (error) {
      throw uniqueViolation(error, '分类编码已存在');
    }
  }

  async updateCategory(id: string, body: unknown, actorId: string) {
    const before = await this.requireCategory(id);
    const parsed = parseCatalogBody(categoryUpdateSchema, body);
    if (parsed.name !== undefined) {
      await this.checkText(parsed.name, '分类名称', 'product_category', id, actorId);
    }
    if (parsed.parentId !== undefined && parsed.parentId !== null) {
      if (parsed.parentId === id) {
        throw new BadRequestException('分类不能作为自己的父级');
      }
      await this.requireCategory(parsed.parentId);
      await this.assertNotDescendant(id, parsed.parentId);
    }
    try {
      const updated = await this.prisma.productCategory.update({
        where: { id },
        data: {
          ...(parsed.code !== undefined ? { code: parsed.code } : {}),
          ...(parsed.name !== undefined ? { name: parsed.name } : {}),
          ...(parsed.parentId !== undefined ? { parentId: parsed.parentId } : {}),
          ...(parsed.sortOrder !== undefined ? { sortOrder: parsed.sortOrder } : {}),
          ...(parsed.enabled !== undefined ? { enabled: parsed.enabled } : {}),
        },
      });
      return { before, updated };
    } catch (error) {
      throw uniqueViolation(error, '分类编码已存在');
    }
  }

  async removeCategory(id: string) {
    const before = await this.requireCategory(id);
    const [children, products] = await Promise.all([
      this.prisma.productCategory.count({ where: { parentId: id } }),
      this.prisma.product.count({ where: { categoryId: id } }),
    ]);
    if (children > 0) {
      throw new ConflictException(`还有 ${children} 个子分类，先删除或迁移子分类`);
    }
    if (products > 0) {
      throw new ConflictException(`还有 ${products} 个商品挂在该分类下，先调整商品分类`);
    }
    await this.prisma.productCategory.delete({ where: { id } });
    return before;
  }

  // ---------- 客观属性标签 ----------

  async listTags(query: unknown) {
    const parsed = parseCatalogBody(tagListQuerySchema, query ?? {});
    const where: Prisma.ProductTagWhereInput = {
      ...(parsed.type ? { type: parsed.type } : {}),
      ...(parsed.keyword
        ? {
            OR: [
              { name: { contains: parsed.keyword, mode: 'insensitive' } },
              { code: { contains: parsed.keyword, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.productTag.findMany({
        where,
        orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }, { code: 'asc' }],
        take: parsed.limit,
        skip: parsed.offset,
      }),
      this.prisma.productTag.count({ where }),
    ]);
    return { items, total };
  }

  async createTag(body: unknown, actorId: string) {
    const parsed = parseCatalogBody(tagCreateSchema, body);
    await this.checkText(parsed.name, '标签名称', 'product_tag', undefined, actorId);
    try {
      return await this.prisma.productTag.create({
        data: {
          code: parsed.code,
          name: parsed.name,
          type: parsed.type,
          sortOrder: parsed.sortOrder,
          enabled: parsed.enabled,
        },
      });
    } catch (error) {
      throw uniqueViolation(error, '标签编码已存在，或同类型下标签名称已存在');
    }
  }

  async updateTag(id: string, body: unknown, actorId: string) {
    const before = await this.requireTag(id);
    const parsed = parseCatalogBody(tagUpdateSchema, body);
    if (parsed.name !== undefined) {
      await this.checkText(parsed.name, '标签名称', 'product_tag', id, actorId);
    }
    try {
      const updated = await this.prisma.productTag.update({
        where: { id },
        data: {
          ...(parsed.code !== undefined ? { code: parsed.code } : {}),
          ...(parsed.name !== undefined ? { name: parsed.name } : {}),
          ...(parsed.type !== undefined ? { type: parsed.type } : {}),
          ...(parsed.sortOrder !== undefined ? { sortOrder: parsed.sortOrder } : {}),
          ...(parsed.enabled !== undefined ? { enabled: parsed.enabled } : {}),
        },
      });
      return { before, updated };
    } catch (error) {
      throw uniqueViolation(error, '标签编码已存在，或同类型下标签名称已存在');
    }
  }

  async removeTag(id: string) {
    const before = await this.requireTag(id);
    const used = await this.prisma.productTagLink.count({ where: { tagId: id } });
    if (used > 0) {
      throw new ConflictException(`该标签已挂在 ${used} 个商品上，先在商品侧解除再删除`);
    }
    await this.prisma.productTag.delete({ where: { id } });
    return before;
  }

  // ---------- 内部 ----------

  private async requireCategory(id: string) {
    const category = await this.prisma.productCategory.findUnique({ where: { id } });
    if (!category) {
      throw new NotFoundException('分类不存在');
    }
    return category;
  }

  private async requireTag(id: string) {
    const tag = await this.prisma.productTag.findUnique({ where: { id } });
    if (!tag) {
      throw new NotFoundException('标签不存在');
    }
    return tag;
  }

  /** 防环：不允许把分类挂到自己的子孙下面（否则树上出现不可达节点） */
  private async assertNotDescendant(categoryId: string, parentId: string): Promise<void> {
    const seen = new Set<string>();
    let cursor: string | null = parentId;
    while (cursor) {
      if (cursor === categoryId) {
        throw new BadRequestException('不能把分类挂到自己的子分类下');
      }
      if (seen.has(cursor)) {
        break;
      }
      seen.add(cursor);
      const row: { parentId: string | null } | null = await this.prisma.productCategory.findUnique({
        where: { id: cursor },
        select: { parentId: true },
      });
      cursor = row?.parentId ?? null;
    }
  }

  /** S5：名称写入即过合规引擎（命中即拒，命中记录由合规服务落 append-only 日志） */
  private async checkText(
    name: string,
    label: string,
    subjectType: string,
    subjectId: string | undefined,
    actorId: string | undefined,
  ): Promise<void> {
    const result = await this.compliance.check({
      scene: 'product_tag',
      text: name,
      field: 'name',
      subjectType,
      subjectId,
      actorId,
    });
    if (result.verdict === 'block') {
      const terms = result.hits.map((hit) => `${hit.term}（${hit.ruleName}）`).join('、');
      throw new BadRequestException(`${label}未通过合规校验：命中 ${terms}`);
    }
  }
}

function uniqueViolation(error: unknown, message: string): Error {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    return new ConflictException(message);
  }
  return error as Error;
}
