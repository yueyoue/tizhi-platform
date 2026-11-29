import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { BODY_PARTS } from '@tizhi/shared';
import { z } from 'zod';

/** 更新单题标签映射：部位必须是枚举、短语 code 必须是库内值 */
export const updateLabelBodySchema = z.object({
  bodyPart: z.enum(BODY_PARTS),
  phraseCode: z.string().min(1, 'phraseCode 必填').max(64, 'phraseCode 过长'),
});

export type UpdateLabelBody = z.infer<typeof updateLabelBodySchema>;

export function parseLabelBody(body: unknown): UpdateLabelBody {
  const result = updateLabelBodySchema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export class LabelItemDto {
  @ApiProperty({ description: '题序', example: 1 })
  seq!: number;

  @ApiProperty({ description: '体质维度', example: 'qixu' })
  dimension!: string;

  @ApiProperty({ description: '标签短语 code（库内值）', example: 'q1' })
  phraseCode!: string;

  @ApiProperty({
    description: '标签文字（表现描述，禁证候名）',
    example: '【占位】第 1 题表现标签',
  })
  labelText!: string;
}

export class LabelGroupDto {
  @ApiProperty({ description: '3D 标注部位', enum: BODY_PARTS })
  bodyPart!: string;

  @ApiProperty({ description: '部位中文名', example: '四肢' })
  bodyPartLabel!: string;

  @ApiProperty({ description: '该部位标签总数（分页前）', example: 3 })
  total!: number;

  @ApiProperty({ description: '是否因每部位上限（3）被折叠', example: false })
  truncated!: boolean;

  @ApiProperty({ type: [LabelItemDto] })
  items!: LabelItemDto[];
}

export class LabelGroupsDto {
  @ApiProperty({ type: [LabelGroupDto] })
  groups!: LabelGroupDto[];
}

export class LabelMappingDto extends LabelItemDto {
  @ApiProperty({ description: '3D 标注部位', enum: BODY_PARTS })
  bodyPart!: string;

  @ApiProperty({ description: '部位中文名', example: '四肢' })
  bodyPartLabel!: string;
}

/** 标签短语库条目：后台映射配置的下拉选项（只能从库内选，禁自由输入） */
export class LabelPhraseDto {
  @ApiProperty({ description: '短语 code（库内值）', example: 'q1' })
  code!: string;

  @ApiProperty({ description: '短语文字（表现描述，禁证候名）', example: '容易疲乏' })
  text!: string;
}

export class LabelPhraseListDto {
  @ApiProperty({ type: [LabelPhraseDto] })
  items!: LabelPhraseDto[];
}

export class LabelUpdateResponseDto {
  @ApiProperty({
    description: '变更前映射（首次配置为 null）',
    type: LabelMappingDto,
    nullable: true,
  })
  before!: LabelMappingDto | null;

  @ApiProperty({ description: '变更后映射', type: LabelMappingDto })
  after!: LabelMappingDto;
}
