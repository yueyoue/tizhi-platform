import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  StorefrontCategoryListDto,
  StorefrontProductDto,
  StorefrontProductListDto,
  StorefrontTagListDto,
} from './dto/storefront.dto';
import { StorefrontService } from './storefront.service';

/**
 * 前台商品浏览（T3.11-A）：公开只读，不要求登录。
 * 只返回在售商品与启用 SKU；草稿/下架对外不可见。
 */
@ApiTags('storefront')
@Controller()
export class StorefrontController {
  constructor(private readonly storefront: StorefrontService) {}

  @Get('products')
  @ApiOperation({ summary: '商品列表（仅在售；可按分类/标签/关键字筛选，分页）' })
  @ApiOkResponse({ type: StorefrontProductListDto })
  async listProducts(@Query() query: unknown): Promise<StorefrontProductListDto> {
    return this.storefront.listProducts(query ?? {});
  }

  @Get('products/:id')
  @ApiOperation({ summary: '商品详情（仅在售；草稿/下架/无可售 SKU 一律 404）' })
  @ApiOkResponse({ type: StorefrontProductDto })
  async detail(@Param('id') id: string): Promise<StorefrontProductDto> {
    return this.storefront.getProduct(id);
  }

  @Get('categories')
  @ApiOperation({ summary: '启用中的商品分类（扁平，含 parentId）' })
  @ApiOkResponse({ type: StorefrontCategoryListDto })
  async categories(): Promise<StorefrontCategoryListDto> {
    return { items: await this.storefront.listCategories() };
  }

  @Get('tags')
  @ApiOperation({ summary: '启用中的客观属性标签（可按 type 过滤）' })
  @ApiOkResponse({ type: StorefrontTagListDto })
  async tags(@Query() query: unknown): Promise<StorefrontTagListDto> {
    return { items: await this.storefront.listTags(query ?? {}) };
  }
}
