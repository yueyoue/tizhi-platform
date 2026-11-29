import { ApiProperty } from '@nestjs/swagger';
import { CONSTITUTION_DIMENSIONS } from '../scale-checksum';
import type { ScaleVersionDetail, ScaleVersionView } from '../scale.service';

export class ScaleOptionDto {
  @ApiProperty({ description: '选项分值（1-5）', example: 1 })
  value!: number;

  @ApiProperty({ description: '选项文案', example: '没有' })
  label!: string;
}

export class ScaleQuestionDto {
  @ApiProperty({ description: '题目顺序（1..N，锁定不可重排）', example: 1 })
  seq!: number;

  @ApiProperty({ description: '体质维度', enum: CONSTITUTION_DIMENSIONS })
  dimension!: string;

  @ApiProperty({ description: '是否反向计分', example: false })
  reverse!: boolean;

  @ApiProperty({ description: '题干', example: '【占位】第 1 题：请按最近一周的实际感受选择' })
  stem!: string;

  @ApiProperty({ type: [ScaleOptionDto] })
  options!: ScaleOptionDto[];
}

export class ScaleVersionDto {
  @ApiProperty({ description: '量表标识', example: 'tcm_standard' })
  code!: string;

  @ApiProperty({ description: '版本号（内容变更必须递增）', example: '0.1.0' })
  version!: string;

  @ApiProperty({ description: '版本状态', enum: ['draft', 'published'] })
  status!: string;

  @ApiProperty({ description: '是否为占位题库（真题到位后置 false）', example: true })
  placeholder!: boolean;

  @ApiProperty({ description: '内容指纹（题干/选项/维度/反向/顺序的 sha256）' })
  checksum!: string;

  @ApiProperty({ description: '题目数量', example: 27 })
  questionCount!: number;

  @ApiProperty({ description: '备注（说明占位/真题状态）', type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ description: '发布时间（ISO8601，未发布为 null）', type: String, nullable: true })
  publishedAt!: string | null;
}

export class ScaleVersionDetailDto extends ScaleVersionDto {
  @ApiProperty({ type: [ScaleQuestionDto] })
  questions!: ScaleQuestionDto[];
}

export class ScaleVersionListDto {
  @ApiProperty({ type: [ScaleVersionDto] })
  items!: ScaleVersionDto[];
}

export function toScaleVersionDto(view: ScaleVersionView): ScaleVersionDto {
  return {
    code: view.code,
    version: view.version,
    status: view.status,
    placeholder: view.placeholder,
    checksum: view.checksum,
    questionCount: view.questionCount,
    note: view.note,
    publishedAt: view.publishedAt ? view.publishedAt.toISOString() : null,
  };
}

export function toScaleDetailDto(view: ScaleVersionDetail): ScaleVersionDetailDto {
  return {
    ...toScaleVersionDto(view),
    questions: view.questions.map((question) => ({
      seq: question.seq,
      dimension: question.dimension,
      reverse: question.reverse,
      stem: question.stem,
      options: question.options.map((option) => ({ value: option.value, label: option.label })),
    })),
  };
}
