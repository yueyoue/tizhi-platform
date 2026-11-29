import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { LabelGroupsDto } from './dto/label.dto';
import {
  ScaleVersionDetailDto,
  ScaleVersionListDto,
  toScaleDetailDto,
  toScaleVersionDto,
} from './dto/scale.dto';
import { LabelService } from './label.service';
import { ScaleService } from './scale.service';

/**
 * 量表配置（T2.1）与标签映射（T2.3）：公开只读（答题前客户端需要题库与标签配置）。
 *
 * 题目不提供任何写接口——「后台无法增删题」由三重保证：无写路由、服务无写方法、
 * seed 侧 checksum 守卫（同版本内容变化直接报错，必须递增版本号）。
 * 标签映射的写入在后台接口（/v1/admin/scale/questions/:seq/label），部位与短语限定枚举/库内。
 */
@ApiTags('scale')
@Controller('scale')
export class ScaleController {
  constructor(
    private readonly scale: ScaleService,
    private readonly labels: LabelService,
  ) {}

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

  @Get('labels')
  @ApiOperation({ summary: '标签映射（按部位分组，每部位最多 3 个，超出折叠）' })
  @ApiOkResponse({ type: LabelGroupsDto })
  async labelGroups(): Promise<LabelGroupsDto> {
    const groups = await this.labels.listGrouped();
    return {
      groups: groups.map((group) => ({
        bodyPart: group.bodyPart,
        bodyPartLabel: group.bodyPartLabel,
        total: group.total,
        truncated: group.truncated,
        items: group.items,
      })),
    };
  }
}
