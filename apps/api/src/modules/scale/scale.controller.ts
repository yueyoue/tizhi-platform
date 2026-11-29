import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  ScaleVersionDetailDto,
  ScaleVersionListDto,
  toScaleDetailDto,
  toScaleVersionDto,
} from './dto/scale.dto';
import { ScaleService } from './scale.service';

/**
 * 量表配置（T2.1）：公开只读（答题前客户端需要题库）。
 *
 * 不提供任何写接口——「后台无法增删题」由三重保证：无写路由、服务无写方法、
 * seed 侧 checksum 守卫（同版本内容变化直接报错，必须递增版本号）。
 */
@ApiTags('scale')
@Controller('scale')
export class ScaleController {
  constructor(private readonly scale: ScaleService) {}

  @Get('current')
  @ApiOperation({ summary: '当前生效量表（27 题结构 + 5 级选项）' })
  @ApiOkResponse({ type: ScaleVersionDetailDto })
  async current(): Promise<ScaleVersionDetailDto> {
    const detail = await this.scale.current();
    if (!detail) {
      throw new NotFoundException('尚未发布量表配置');
    }
    return toScaleDetailDto(detail);
  }

  @Get('versions')
  @ApiOperation({ summary: '量表版本列表' })
  @ApiOkResponse({ type: ScaleVersionListDto })
  async versions(): Promise<ScaleVersionListDto> {
    const items = await this.scale.listVersions();
    return { items: items.map(toScaleVersionDto) };
  }

  @Get('versions/:version')
  @ApiOperation({ summary: '指定版本量表详情（题目按 seq 升序）' })
  @ApiOkResponse({ type: ScaleVersionDetailDto })
  async version(@Param('version') version: string): Promise<ScaleVersionDetailDto> {
    const detail = await this.scale.getVersion(version);
    if (!detail) {
      throw new NotFoundException('量表版本不存在');
    }
    return toScaleDetailDto(detail);
  }
}
