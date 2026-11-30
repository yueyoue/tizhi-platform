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
import type { ProductCategory, ProductTag } from '@prisma/client';

import { AuditService } from '../admin/audit.service';
import { AdminRequest, RbacGuard } from '../admin/rbac.guard';
import { RequirePermission } from '../admin/require-permission.decorator';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { AuthUser } from '../auth/current-user.decorator';
import { CatalogService } from './catalog.service';
import {
  ProductCategoryDto,
  ProductCategoryListDto,
  ProductTagDto,
  ProductTagListDto,
} from './dto/catalog.dto';

/**
 * 分类与客观属性标签后台管理（T3.2，需求 §5.1 商品管理「分类、标签（客观属性标签库）」）。
 *
 * 权限沿用商品域：product:read 只读 / product:write 运营维护（§6.2 矩阵）；
 * 全部写操作写审计（§5.1 硬性要求），资源标识 product_category / product_tag。
 */
@ApiTags('admin')
@Controller('admin')
@UseGuards(AccessTokenGuard, RbacGuard)
export class CatalogController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly audit: AuditService,
  ) {}

  // ---------- 分类 ----------

  @Get('product-categories')
  @RequirePermission('product', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '分类列表（扁平返回，含 parentId，由前端组树）' })
  @ApiOkResponse({ type: ProductCategoryListDto })
  async listCategories(): Promise<ProductCategoryListDto> {
    const items = await this.catalog.listCategories();
    return { items: items.map(toCategoryDto) };
  }

  @Post('product-categories')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '新建分类（名称写入过合规引擎，S5）' })
  @ApiOkResponse({ type: ProductCategoryDto })
  async createCategory(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductCategoryDto> {
    const created = await this.catalog.createCategory(body ?? {}, user.userId);
    await this.record(req, user.userId, 'product_category.create', created.id, null, created);
    return toCategoryDto(created);
  }

  @Put('product-categories/:id')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新分类（改名重新过合规；不允许挂到自己的子分类下）' })
  @ApiOkResponse({ type: ProductCategoryDto })
  async updateCategory(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductCategoryDto> {
    const { before, updated } = await this.catalog.updateCategory(id, body ?? {}, user.userId);
    await this.record(req, user.userId, 'product_category.update', id, before, updated);
    return toCategoryDto(updated);
  }

  @Delete('product-categories/:id')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除分类（有子分类或商品占用时报 409）' })
  @ApiOkResponse({ type: ProductCategoryDto })
  async removeCategory(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: AdminRequest,
  ): Promise<ProductCategoryDto> {
    const deleted = await this.catalog.removeCategory(id);
    await this.record(req, user.userId, 'product_category.delete', id, deleted, null);
    return toCategoryDto(deleted);
  }

  // ---------- 客观属性标签 ----------

  @Get('product-tags')
  @RequirePermission('product', 'read')
  @ApiBearerAuth()
  @ApiOperation({ summary: '标签库列表（按类型/关键字过滤）' })
  @ApiOkResponse({ type: ProductTagListDto })
  async listTags(@Query() query: unknown): Promise<ProductTagListDto> {
    const { items, total } = await this.catalog.listTags(query ?? {});
    return { items: items.map(toTagDto), total };
  }

  @Post('product-tags')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '新建标签（7 类客观属性；名称命中功效词即拒，S5）' })
  @ApiOkResponse({ type: ProductTagDto })
  async createTag(
    @AuthUser() user: { userId: string },
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductTagDto> {
    const created = await this.catalog.createTag(body ?? {}, user.userId);
    await this.record(req, user.userId, 'product_tag.create', created.id, null, created);
    return toTagDto(created);
  }

  @Put('product-tags/:id')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新标签（改名重新过合规）' })
  @ApiOkResponse({ type: ProductTagDto })
  async updateTag(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ): Promise<ProductTagDto> {
    const { before, updated } = await this.catalog.updateTag(id, body ?? {}, user.userId);
    await this.record(req, user.userId, 'product_tag.update', id, before, updated);
    return toTagDto(updated);
  }

  @Delete('product-tags/:id')
  @RequirePermission('product', 'write')
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除标签（已挂在商品上时报 409）' })
  @ApiOkResponse({ type: ProductTagDto })
  async removeTag(
    @AuthUser() user: { userId: string },
    @Param('id') id: string,
    @Req() req: AdminRequest,
  ): Promise<ProductTagDto> {
    const deleted = await this.catalog.removeTag(id);
    await this.record(req, user.userId, 'product_tag.delete', id, deleted, null);
    return toTagDto(deleted);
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
}

function toCategoryDto(category: ProductCategory): ProductCategoryDto {
  return {
    id: category.id,
    code: category.code,
    name: category.name,
    parentId: category.parentId,
    sortOrder: category.sortOrder,
    enabled: category.enabled,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

function toTagDto(tag: ProductTag): ProductTagDto {
  return {
    id: tag.id,
    code: tag.code,
    name: tag.name,
    type: tag.type,
    sortOrder: tag.sortOrder,
    enabled: tag.enabled,
    createdAt: tag.createdAt.toISOString(),
    updatedAt: tag.updatedAt.toISOString(),
  };
}
