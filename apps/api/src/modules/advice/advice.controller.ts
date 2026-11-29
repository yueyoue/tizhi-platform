import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CONSTITUTION_DIMENSIONS, type ConstitutionDimension } from '@tizhi/shared';

import { AdviceService } from './advice.service';
import { AdviceLibraryDto, FoodListDto, toAdviceLibraryDto } from './dto/advice.dto';

/**
 * 建议条目库（T2.5）：公开只读，供结果页与 AI 改写取用。
 * 四分区固定顺序返回；`dimension` 用于过滤出「通用 + 适配该体质」的条目。
 */
@ApiTags('advice')
@Controller('advice')
export class AdviceController {
  constructor(private readonly advice: AdviceService) {}

  @Get('current')
  @ApiOperation({ summary: '当前建议库（四分区固定顺序）' })
  @ApiQuery({
    name: 'dimension',
    required: false,
    description: 'optional 体质维度，过滤通用+适配条目',
  })
  @ApiOkResponse({ type: AdviceLibraryDto })
  async current(@Query('dimension') dimension?: string): Promise<AdviceLibraryDto> {
    let filter: ConstitutionDimension | undefined;
    if (dimension) {
      if (!(CONSTITUTION_DIMENSIONS as readonly string[]).includes(dimension)) {
        throw new BadRequestException('dimension 不在九体质枚举内');
      }
      filter = dimension as ConstitutionDimension;
    }
    return toAdviceLibraryDto(await this.advice.current(filter));
  }

  @Get('foods')
  @ApiOperation({ summary: '食材白名单目录（《既是食品又是中药材的物质目录》）' })
  @ApiOkResponse({ type: FoodListDto })
  async foods(): Promise<FoodListDto> {
    return { items: await this.advice.listFoods() };
  }
}
