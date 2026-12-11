import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

import type { MetricsOverviewDto } from '../metrics-core';

/** 报表查询：可选闭区间 [from, to]，ISO 日期或日期时间；缺省为全部时间 */
export const metricsQuerySchema = z.object({
  from: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'from 必须是 ISO 日期或日期时间'))
    .optional(),
  to: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'to 必须是 ISO 日期或日期时间'))
    .optional(),
});

export type MetricsQueryInput = z.infer<typeof metricsQuerySchema>;

export function parseMetricsQuery(raw: unknown): MetricsQueryInput {
  const result = metricsQuerySchema.safeParse(raw ?? {});
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  const { from, to } = result.data;
  if (from && to && new Date(from) > new Date(to)) {
    throw new BadRequestException('from 不得晚于 to');
  }
  return result.data;
}

export class FunnelStepDtoClass {
  @ApiProperty({ enum: ['view', 'order', 'paid'], description: '漏斗步骤' })
  step!: 'view' | 'order' | 'paid';

  @ApiProperty({ description: '该步骤事件/订单数' })
  count!: number;

  @ApiProperty({ description: '相对第一步（浏览）的转化率，0–1' })
  conversionRate!: number;
}

export class MetricsOverviewDtoClass implements MetricsOverviewDto {
  @ApiProperty({ description: '统计区间起点（ISO）' })
  from!: string;

  @ApiProperty({ description: '统计区间终点（ISO）' })
  to!: string;

  @ApiProperty({ description: 'GMV（分）：已成交订单实付金额合计' })
  gmvCents!: number;

  @ApiProperty({ description: '窗口内创建订单总数' })
  orderCount!: number;

  @ApiProperty({ description: '支付订单数（有 paidAt）' })
  paidOrderCount!: number;

  @ApiProperty({ description: '各状态订单数', type: Object })
  ordersByStatus!: Record<string, number>;

  @ApiProperty({ description: '评测会话总数' })
  assessmentSessions!: number;

  @ApiProperty({ description: '已提交评测会话数' })
  submittedSessions!: number;

  @ApiProperty({ description: '评测完成率（0–1）' })
  assessmentCompletionRate!: number;

  @ApiProperty({ description: '报告完成率（0–1）' })
  reportCompletionRate!: number;

  @ApiProperty({ type: [FunnelStepDtoClass], description: '转化漏斗：浏览 → 下单 → 支付' })
  funnel!: FunnelStepDtoClass[];
}
