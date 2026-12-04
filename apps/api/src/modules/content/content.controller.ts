import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CONTENT_CATEGORIES } from './dto/content.dto';
import { ContentDto, ContentListDto } from './dto/content.dto';
import { toContentDto } from './content.mapper';
import { ContentService } from './content.service';

/** 内容前台（T4.2）：公开只读，只有 published 可见；详情不挂载商品 */
@ApiTags('contents')
@Controller('contents')
export class ContentController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @ApiOperation({ summary: '内容列表（已发布、分页、栏目筛选）' })
  @ApiOkResponse({ type: ContentListDto })
  async list(
    @Query('category') category?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ContentListDto> {
    const result = await this.content.listPublished({ category, limit, offset });
    return { items: result.items.map(toContentDto), total: result.total };
  }

  @Get(':id')
  @ApiOperation({ summary: '内容详情（仅已发布；无商品挂载）' })
  @ApiOkResponse({ type: ContentDto })
  async detail(@Param('id') id: string): Promise<ContentDto> {
    return toContentDto(await this.content.getPublished(id));
  }
}

@ApiTags('contents')
@Controller('content-categories')
export class ContentCategoryController {
  @Get()
  @ApiOperation({ summary: '内容栏目（体质科普/食材百科/四季养生/作息运动）' })
  @ApiOkResponse({ type: [Object] })
  list() {
    return CONTENT_CATEGORIES.map((value) => ({ value }));
  }
}
