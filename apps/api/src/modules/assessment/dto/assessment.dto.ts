import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

/** 分屏保存：一次提交一屏题目（题序 + 5 级分值），服务端按题序合并 */
export const saveAnswersBodySchema = z.object({
  answers: z
    .array(
      z.object({
        seq: z.coerce.number().int().min(1, '题序必须为正整数'),
        value: z.coerce.number().int().min(1, '分值只能为 1-5').max(5, '分值只能为 1-5'),
      }),
    )
    .min(1, '至少提交一道题的作答'),
});

export type SaveAnswersBody = z.infer<typeof saveAnswersBodySchema>;

export function parseAssessmentBody(body: unknown): SaveAnswersBody {
  const result = saveAnswersBodySchema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export const assessmentStatuses = ['in_progress', 'submitted'] as const;

export class AssessmentSessionDto {
  @ApiProperty({ description: '会话 ID' })
  id!: string;

  @ApiProperty({ description: '会话状态', enum: assessmentStatuses })
  status!: string;

  @ApiProperty({ description: '锁定的量表版本', example: '0.1.0' })
  version!: string;

  @ApiProperty({ description: '题目总数', example: 27 })
  questionCount!: number;

  @ApiProperty({ description: '已答题数', example: 7 })
  answeredCount!: number;

  @ApiProperty({ description: '已答题序（升序）', type: [Number], example: [1, 2, 3] })
  answeredSeqs!: number[];

  @ApiProperty({
    description: '作答快照：题序 → 分值（1-5）',
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { '1': 3, '2': 5 },
  })
  answers!: Record<number, number>;

  @ApiProperty({ description: '创建时间（ISO8601）' })
  createdAt!: string;

  @ApiProperty({ description: '最后更新时间（ISO8601）' })
  updatedAt!: string;

  @ApiProperty({ description: '提交时间（ISO8601，未提交为 null）', type: String, nullable: true })
  submittedAt!: string | null;
}

export class AssessmentResultDto {
  @ApiProperty({ description: '会话 ID' })
  sessionId!: string;

  @ApiProperty({ description: '会话状态', enum: assessmentStatuses })
  status!: string;

  @ApiProperty({ description: '提交时间（ISO8601）', type: String, nullable: true })
  submittedAt!: string | null;

  @ApiProperty({
    description: '结构化判定结果（各维度分、阈值档位、主体质、兼夹；与 T2.2 纯函数输出一致）',
    type: 'object',
    additionalProperties: true,
  })
  result!: Record<string, unknown>;

  @ApiProperty({ description: '结论文案', example: '主体质：气虚质；兼夹倾向：痰湿质（倾向）' })
  conclusion!: string;
}
