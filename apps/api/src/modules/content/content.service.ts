import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Content, ContentVersion, FeatureSwitch } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';
import { AuditContext, AuditService } from '../admin/audit.service';
import { ComplianceService } from '../compliance/compliance.service';
import {
  FEATURE_SWITCH_DEFAULTS,
  FEATURE_SWITCH_KEYS,
  parseContentBody,
  contentCreateSchema,
  contentReviewSchema,
  featureSwitchSchema,
  trackEventSchema,
} from './dto/content.dto';

export interface Page<T> {
  items: T[];
  total: number;
}

export interface ProductCard {
  productId: string;
  title: string;
  spec: string | null;
  priceCents: number;
}

export interface Recommendation {
  scene: string;
  ingredientListEntry: boolean;
  items: ProductCard[];
}

function clamp(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(Math.trunc(parsed), min), max);
}

/**
 * 内容频道与推荐（T4.1–T4.4）。
 *
 * - 发布流：撰写 → 合规预检 → 提交复核 → 人工复核 → 发布 → 版本留痕，未复核不得发布；
 * - 内容前台只给 published，详情不含商品挂载；
 * - 推荐只按浏览/购买行为与客观食材分类，四模式独立开关可全关（需求 §4.5）。
 */
@Injectable()
export class ContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly compliance: ComplianceService,
  ) {}

  async create(
    authorId: string,
    body: unknown,
    ctx: AuditContext,
    role: string | null,
  ): Promise<Content> {
    const input = parseContentBody(contentCreateSchema, body);
    await this.guardText(input.title, 'title', authorId);
    await this.guardText(input.summary, 'summary', authorId);
    await this.guardText(input.body, 'body', authorId);

    const content = await this.prisma.content.create({
      data: {
        contentNo: buildNo('CT'),
        category: input.category,
        title: input.title,
        summary: input.summary,
        body: input.body,
        coverKey: input.coverKey ?? null,
        authorId,
        status: 'draft',
        version: 1,
      },
    });
    await this.version(content, authorId, null, '撰写');
    await this.audit.record({
      actorId: authorId,
      actorRole: role,
      action: 'content.create',
      resource: 'content',
      resourceId: content.id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
    return content;
  }

  async submit(
    id: string,
    authorId: string,
    ctx: AuditContext,
    role: string | null,
  ): Promise<Content> {
    const content = await this.prisma.content.findUnique({ where: { id } });
    if (!content) throw new NotFoundException('内容不存在');
    if (content.status !== 'draft' && content.status !== 'rejected') {
      throw new ConflictException('当前状态不可提交复核');
    }
    if (content.authorId !== authorId && !this.canReview(role)) {
      throw new ForbiddenException('只能提交自己的内容');
    }
    const updated = await this.prisma.content.update({
      where: { id },
      data: { status: 'review', rejectReason: null, version: { increment: 1 } },
    });
    await this.version(updated, authorId, null, '提交复核');
    await this.audit.record({
      actorId: authorId,
      actorRole: role,
      action: 'content.submit',
      resource: 'content',
      resourceId: id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
    return updated;
  }

  async review(
    id: string,
    reviewerId: string,
    body: unknown,
    ctx: AuditContext,
    role: string | null,
  ): Promise<Content> {
    const input = parseContentBody(contentReviewSchema, body);
    const content = await this.prisma.content.findUnique({ where: { id } });
    if (!content) throw new NotFoundException('内容不存在');
    if (content.status !== 'review') {
      throw new ConflictException('仅待复核内容可审核');
    }
    if (content.authorId === reviewerId) {
      throw new ForbiddenException('作者不可复核自己的内容');
    }
    if (input.action === 'approve') {
      await this.guardText(content.title, 'title', reviewerId, id);
      await this.guardText(content.summary, 'summary', reviewerId, id);
      await this.guardText(content.body, 'body', reviewerId, id);
    }
    const updated = await this.prisma.content.update({
      where: { id },
      data: {
        status: input.action === 'approve' ? 'review' : 'rejected',
        reviewerId,
        reviewedAt: new Date(),
        rejectReason: input.action === 'reject' ? (input.reason ?? null) : null,
      },
    });
    // 复核只登记 reviewer/reviewedAt；版本留痕在提交与发布两处生成，避免同版本号重复
    await this.audit.record({
      actorId: reviewerId,
      actorRole: role,
      action: `content.review.${input.action}`,
      resource: 'content',
      resourceId: id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
    return updated;
  }

  /** 硬验收：未复核（reviewerId 为空）或非 review 状态不得发布 */
  async publish(
    id: string,
    actorId: string,
    ctx: AuditContext,
    role: string | null,
  ): Promise<Content> {
    const content = await this.prisma.content.findUnique({ where: { id } });
    if (!content) throw new NotFoundException('内容不存在');
    if (content.status !== 'review') {
      throw new ConflictException('仅已提交复核的内容可发布');
    }
    if (!content.reviewerId) {
      throw new ConflictException('内容尚未人工复核，不得发布');
    }
    const updated = await this.prisma.content.update({
      where: { id },
      data: { status: 'published', publishedAt: new Date(), version: { increment: 1 } },
    });
    await this.version(updated, actorId, content.reviewerId, '发布');
    await this.audit.record({
      actorId,
      actorRole: role,
      action: 'content.publish',
      resource: 'content',
      resourceId: id,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { status: content.status, version: content.version },
      after: { status: 'published', version: updated.version, reviewerId: content.reviewerId },
    });
    return updated;
  }

  async listPublished(query: unknown): Promise<Page<Content>> {
    const page = query as { category?: string; limit?: string; offset?: string };
    const take = clamp(page?.limit, 20, 1, 50);
    const skip = clamp(page?.offset, 0, 0, 100_000);
    const where: Prisma.ContentWhereInput = {
      status: 'published',
      ...(page?.category ? { category: page.category as never } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.content.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.content.count({ where }),
    ]);
    return { items, total };
  }

  async getPublished(id: string): Promise<Content> {
    const content = await this.prisma.content.findUnique({ where: { id } });
    if (!content || content.status !== 'published') {
      throw new NotFoundException('内容不存在或未发布');
    }
    return content;
  }

  async listForAdmin(query: unknown): Promise<Page<Content>> {
    const page = query as { status?: string; category?: string; limit?: string; offset?: string };
    const take = clamp(page?.limit, 50, 1, 100);
    const skip = clamp(page?.offset, 0, 0, 100_000);
    const where: Prisma.ContentWhereInput = {
      ...(page?.status ? { status: page.status as never } : {}),
      ...(page?.category ? { category: page.category as never } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.content.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip }),
      this.prisma.content.count({ where }),
    ]);
    return { items, total };
  }

  async versions(id: string): Promise<{ items: ContentVersion[]; total: number }> {
    const items = await this.prisma.contentVersion.findMany({
      where: { contentId: id },
      orderBy: { version: 'desc' },
    });
    return { items, total: items.length };
  }

  /** 模式 3：仅食材科普内容可挂相关商品，卡片只给客观规格与价格 */
  async attachProduct(
    contentId: string,
    productId: string,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<void> {
    const content = await this.prisma.content.findUnique({ where: { id: contentId } });
    if (!content) throw new NotFoundException('内容不存在');
    if (content.category !== 'ingredient') {
      throw new ConflictException('仅食材科普内容可挂载相关商品');
    }
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundException('商品不存在');
    await this.prisma.contentProductLink.create({ data: { contentId, productId } });
    await this.audit.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'content.attach_product',
      resource: 'content',
      resourceId: contentId,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      after: { productId },
    });
  }

  async track(
    userId: string,
    body: unknown,
    clientType: string,
    ctx: AuditContext,
    role: string | null,
  ): Promise<void> {
    const input = parseContentBody(trackEventSchema, body);
    await this.prisma.trackingEvent.create({
      data: {
        userId,
        clientType: input.clientType ?? clientType,
        eventType: input.eventType,
        targetType: input.targetType,
        targetId: input.targetId,
      },
    });
    await this.audit.record({
      actorId: userId,
      actorRole: role,
      action: 'tracking.create',
      resource: 'content',
      resourceId: input.targetId,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
  }

  async recommend(
    scene: string,
    contentId: string | undefined,
    userId: string | null,
  ): Promise<Recommendation> {
    const switches = await this.switchesFromDb();
    const enabled = (key: string) => switches[key] ?? FEATURE_SWITCH_DEFAULTS[key] ?? false;

    if (scene === 'report') {
      // 模式 2 永不植入正文商品链接；模式 1 只给食材清单文字入口
      return {
        scene,
        ingredientListEntry: enabled('mode1_report_ingredient_entry'),
        items: [],
      };
    }
    if (scene === 'content') {
      if (!enabled('mode3_content_goods') || !contentId) {
        return { scene, ingredientListEntry: false, items: [] };
      }
      const content = await this.prisma.content.findUnique({ where: { id: contentId } });
      if (!content || content.status !== 'published' || content.category !== 'ingredient') {
        return { scene, ingredientListEntry: false, items: [] };
      }
      const links = await this.prisma.contentProductLink.findMany({
        where: { contentId },
        orderBy: { createdAt: 'desc' },
        take: 6,
      });
      return {
        scene,
        ingredientListEntry: false,
        items: await this.cards(links.map((link) => link.productId)),
      };
    }
    if (!enabled('mode4_home_guess_you_like')) {
      return { scene, ingredientListEntry: false, items: [] };
    }
    const recent = userId
      ? await this.prisma.trackingEvent.findMany({
          where: { userId, targetType: 'product', eventType: { in: ['view', 'order'] } },
          orderBy: { createdAt: 'desc' },
          take: 12,
        })
      : [];
    const ids: string[] = [];
    for (const event of recent) {
      if (!ids.includes(event.targetId)) ids.push(event.targetId);
      if (ids.length >= 6) break;
    }
    if (ids.length === 0) {
      const fallback = await this.prisma.product.findMany({
        where: { status: 'on_sale' },
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: { skus: true },
      });
      return { scene, ingredientListEntry: false, items: this.fallbackCards(fallback) };
    }
    return { scene, ingredientListEntry: false, items: await this.cards(ids) };
  }

  async listSwitches(): Promise<FeatureSwitch[]> {
    await this.ensureSwitches();
    return this.prisma.featureSwitch.findMany({ orderBy: { key: 'asc' } });
  }

  async setSwitch(
    key: string,
    body: unknown,
    ctx: AuditContext,
    actor: { userId: string; role: string | null },
  ): Promise<FeatureSwitch> {
    if (!FEATURE_SWITCH_KEYS.includes(key)) {
      throw new BadRequestException(`未知模式开关：${key}`);
    }
    const input = parseContentBody(featureSwitchSchema, body);
    await this.ensureSwitches();
    const updated = await this.prisma.featureSwitch.update({
      where: { key },
      data: { enabled: input.enabled },
    });
    await this.audit.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'feature_switch.update',
      resource: 'system',
      resourceId: key,
      result: 'success',
      method: ctx.method,
      path: ctx.path,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      before: { enabled: !input.enabled },
      after: { enabled: input.enabled },
    });
    return updated;
  }

  private async cards(ids: string[]): Promise<ProductCard[]> {
    if (ids.length === 0) return [];
    const products = await this.prisma.product.findMany({
      where: { id: { in: ids }, status: 'on_sale' },
      include: { skus: true },
    });
    const byId = new Map(products.map((product) => [product.id, product]));
    const result: ProductCard[] = [];
    for (const id of ids) {
      const product = byId.get(id);
      if (!product) continue;
      const skus = product.skus.filter((sku) => sku.status === 'enabled');
      if (skus.length === 0) continue;
      const min = Math.min(...skus.map((sku) => sku.priceCents));
      result.push({
        productId: product.id,
        title: product.title,
        spec: skus.find((sku) => sku.priceCents === min)?.spec ?? null,
        priceCents: min,
      });
      if (result.length >= 6) break;
    }
    return result;
  }

  private fallbackCards(
    products: Array<{
      id: string;
      title: string;
      skus: Array<{ status: string; priceCents: number; spec: string }>;
    }>,
  ): ProductCard[] {
    return products.flatMap((product) => {
      const skus = product.skus.filter((sku) => sku.status === 'enabled');
      if (skus.length === 0) return [];
      const min = Math.min(...skus.map((sku) => sku.priceCents));
      return [
        {
          productId: product.id,
          title: product.title,
          spec: skus.find((sku) => sku.priceCents === min)?.spec ?? null,
          priceCents: min,
        },
      ];
    });
  }

  private async switchesFromDb(): Promise<Record<string, boolean>> {
    await this.ensureSwitches();
    const rows = await this.prisma.featureSwitch.findMany();
    return Object.fromEntries(rows.map((row) => [row.key, row.enabled]));
  }

  private async ensureSwitches(): Promise<void> {
    for (const [key, enabled] of Object.entries(FEATURE_SWITCH_DEFAULTS)) {
      await this.prisma.featureSwitch.upsert({
        where: { key },
        create: { key, enabled },
        update: {},
      });
    }
  }

  private canReview(role: string | null): boolean {
    return role === 'content_editor' || role === 'compliance_reviewer' || role === 'platform_ops';
  }

  private async version(
    content: Content,
    actorId: string,
    reviewerId: string | null,
    note: string,
  ): Promise<void> {
    await this.prisma.contentVersion.create({
      data: {
        contentId: content.id,
        version: content.version,
        category: content.category,
        title: content.title,
        summary: content.summary,
        body: content.body,
        authorId: actorId,
        reviewerId,
        note,
      },
    });
  }

  private async guardText(
    text: string,
    field: 'title' | 'summary' | 'body',
    actorId: string,
    subjectId?: string,
  ): Promise<void> {
    const check = await this.compliance.check({
      scene: 'content',
      text,
      field,
      subjectType: 'content',
      subjectId,
      actorId,
      clientType: 'web',
    });
    if (check.verdict === 'block') {
      const terms = check.hits.map((hit) => hit.term).join('、');
      throw new BadRequestException(`内容${field}命中禁用词（${terms}），请修改后再提交`);
    }
  }
}

/** 内容编号：CT + yyyyMMddHHmmss + 4 位随机 */
function buildNo(prefix: string, now = new Date()): string {
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
  return `${prefix}${stamp}${pad(Math.floor(Math.random() * 10_000), 4)}`;
}
