import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AuditService } from '../admin/audit.service';
import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { ProductDto, ProductImageUploadResultDto, ProductListDto, SkuDto } from './dto/product.dto';
import { ProductService } from './product.service';

type ProductView = {
  id: string;
  code: string;
  title: string;
  sellingPoint: string | null;
  detail: string;
  status: string;
  attributes: unknown;
  imageKeys: string[];
  categoryId: string | null;
  category: { name: string } | null;
  tagLinks: { tag: { id: string; code: string; name: string; type: string } }[];
  skus: {
    id: string;
    spec: string;
    priceCents: number;
    costCents: number | null;
    stock: number;
    status: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
};

/**
 * 商品与 SKU 后台管理（T3.1，需求 §4.3/§5.1）。
 *
 * 权限按 §6.2 矩阵：product:read（多角色只读）/ product:write（运营）。
 * 全部写操作写审计（S4 口径）；文案写入过合规引擎（S5）；图片私有桶签名 URL（S6）。
 * 金额（priceCents）只在服务端落库与流转，接口不接受客户端计算值以外的任何金额来源（S1）。
 */
@ApiTags('admin')
@Controller('admin/products')
@UseGuards(AccessTokenGuard, RbacGuard)
export class ProductController {
  constructor(
    private readonly products: ProductService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  @RequirePermission('product', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '商品列表（按状态/关键字过滤，分页）' })
  @ApiOkResponse({ type: ProductListDto })
  async list(@Query() query: unknown): Promise<ProductListDto> {
    const { items, total } = await this.products.list(query ?? {});
    return { items: await Promise.all(items.map((item) => this.toDto(item))), total };
  }

  @Get(':id')
  @RequirePermission('product', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '商品详情（含 SKU 与图片签名 URL）' })
  @ApiOkResponse({ type: ProductDto })
  async get(@Param('id') id: string): Promise<ProductDto> {
    return this.toDto(await this.products.get(id));
  }

  @Post()
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '新建商品（标题/卖点/详情/属性值过合规引擎，S5）' })
  @ApiOkResponse({ type: ProductDto })
  async create(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductDto> {
    const created = await this.products.create(body ?? {}, { actorId: user.userId });
    await this.record(req, user.userId, 'product.create', created.id, null, created);
    return this.toDto(created);
  }

  @Put(':id')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新商品（上架需至少一个启用 SKU；文案过合规引擎）' })
  @ApiOkResponse({ type: ProductDto })
  async update(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductDto> {
    const before = await this.products.get(id);
    const updated = await this.products.update(id, body ?? {}, { actorId: user.userId });
    await this.record(req, user.userId, 'product.update', id, before, updated);
    return this.toDto(updated);
  }

  @Delete(':id')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除商品（在售商品需先下架；级联删除 SKU，尽力清理图片）' })
  @ApiOkResponse({ type: ProductDto })
  async remove(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: AdminRequest,
  ): Promise<ProductDto> {
    const deleted = await this.products.remove(id);
    await this.record(req, user.userId, 'product.delete', id, deleted, null);
    return this.toDto(deleted);
  }

  @Post(':id/skus')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '新增 SKU（规格组合在商品内唯一，重复报 409）' })
  @ApiOkResponse({ type: ProductDto })
  async createSku(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductDto> {
    const updated = await this.products.createSku(id, body ?? {});
    await this.record(req, user.userId, 'product.sku.create', id, null, updated);
    return this.toDto(updated);
  }

  @Put(':id/skus/:skuId')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新 SKU（价格为整数分，服务端唯一写入口，S1）' })
  @ApiOkResponse({ type: ProductDto })
  async updateSku(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Param('skuId') skuId: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductDto> {
    const before = await this.products.get(id);
    const updated = await this.products.updateSku(id, skuId, body ?? {});
    await this.record(req, user.userId, 'product.sku.update', skuId, before, updated);
    return this.toDto(updated);
  }

  @Delete(':id/skus/:skuId')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除 SKU' })
  @ApiOkResponse({ type: ProductDto })
  async removeSku(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Param('skuId') skuId: string,
    @Req() req: AdminRequest,
  ): Promise<ProductDto> {
    const before = await this.products.get(id);
    const updated = await this.products.removeSku(id, skuId);
    await this.record(req, user.userId, 'product.sku.delete', skuId, before, updated);
    return this.toDto(updated);
  }

  @Post(':id/images')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({
    summary: '上传商品图片（Base64 JSON；类型白名单 + 魔数校验 + 5MB 上限，S6）',
  })
  @ApiOkResponse({ type: ProductImageUploadResultDto })
  async addImage(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductImageUploadResultDto> {
    const updated = await this.products.addImage(id, body ?? {});
    const key = updated.imageKeys[updated.imageKeys.length - 1];
    await this.record(req, user.userId, 'product.image.upload', id, null, { key });
    const raw = (body ?? {}) as { contentType?: string; dataBase64?: string };
    return {
      key,
      url: (await this.products.signedImages([key]))[0].url,
      size: raw.dataBase64 ? Buffer.from(raw.dataBase64, 'base64').length : 0,
      contentType: raw.contentType ?? '',
    };
  }

  @Delete(':id/images')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除商品图片（key 走 query；对象存储尽力清理）' })
  @ApiOkResponse({ type: ProductDto })
  async removeImage(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Query('key') key: string,
    @Req() req: AdminRequest,
  ): Promise<ProductDto> {
    await this.products.get(id); // 存在性校验（不存在抛 404）
    const updated = await this.products.removeImage(id, key);
    await this.record(req, user.userId, 'product.image.delete', id, { key }, null);
    return this.toDto(updated);
  }

  @Put(':id/taxonomy')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '设置商品分类与客观属性标签（T3.2；标签整体替换）' })
  @ApiOkResponse({ type: ProductDto })
  async setTaxonomy(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductDto> {
    const before = await this.products.get(id);
    const updated = await this.products.setTaxonomy(id, body ?? {});
    await this.record(req, user.userId, 'product.taxonomy.update', id, before, updated);
    return this.toDto(updated);
  }

  private async record(
    req: AdminRequest,
    actorId: string,
    action: string,
    resourceId: string,
    before: unknown,
    after: unknown,
  ): Promise<void> {
    const userAgent = req.headers['user-agent'];
    await this.audit.record({
      actorId,
      actorRole: req.adminRole ?? null,
      action,
      resource: 'product',
      resourceId,
      result: 'success',
      method: req.method ?? 'POST',
      path: req.url ?? '',
      ip: req.ip,
      userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      before,
      after,
    });
  }

  private async toDto(product: ProductView): Promise<ProductDto> {
    return {
      id: product.id,
      code: product.code,
      title: product.title,
      sellingPoint: product.sellingPoint,
      detail: product.detail,
      status: product.status,
      images: await this.products.signedImages(product.imageKeys),
      attributes: (product.attributes as Record<string, string>) ?? {},
      categoryId: product.categoryId,
      categoryName: product.category?.name ?? null,
      tags: product.tagLinks.map((link) => ({
        id: link.tag.id,
        code: link.tag.code,
        name: link.tag.name,
        type: link.tag.type,
      })),
      skus: product.skus.map((sku): SkuDto => ({
        id: sku.id,
        spec: sku.spec,
        priceCents: sku.priceCents,
        costCents: sku.costCents,
        stock: sku.stock,
        status: sku.status,
      })),
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    };
  }
}
