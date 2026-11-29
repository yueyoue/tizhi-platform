import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { ADVICE_PARTITIONS, CONSTITUTION_DIMENSIONS } from '@tizhi/shared';
import { z } from 'zod';

/** 新建建议条目（写入 draft 版本） */
export const adviceEntryCreateSchema = z.object({
  version: z.string().min(1, 'version 必填').max(32),
  entryCode: z.string().min(1, 'entryCode 必填').max(64),
  partition: z.enum(ADVICE_PARTITIONS),
  title: z.string().min(1, 'title 必填').max(60),
  body: z.string().min(1, 'body 必填').max(400),
  foodCodes: z.array(z.string().min(1).max(64)).max(10).optional(),
  suitableDimensions: z.array(z.enum(CONSTITUTION_DIMENSIONS)).max(9).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
});

/** 修改建议条目（不含 version：版本由条目所属决定） */
export const adviceEntryUpdateSchema = adviceEntryCreateSchema.omit({ version: true });

/** 新建建议库版本（draft） */
export const adviceVersionCreateSchema = z.object({
  version: z.string().min(1, 'version 必填').max(32),
  note: z.string().max(200).optional(),
});

export type AdviceEntryCreateInput = z.infer<typeof adviceEntryCreateSchema>;
export type AdviceEntryUpdateInput = z.infer<typeof adviceEntryUpdateSchema>;
export type AdviceVersionCreateInput = z.infer<typeof adviceVersionCreateSchema>;

export function parseAdviceBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export class FoodDto {
  @ApiProperty({ description: '白名单 code', example: 'yam' })
  code!: string;

  @ApiProperty({ description: '食材通用名（不含品牌）', example: '山药' })
  name!: string;

  @ApiProperty({ description: '目录分类', type: String, nullable: true, example: '药食同源' })
  category!: string | null;
}

export class FoodListDto {
  @ApiProperty({ type: [FoodDto] })
  items!: FoodDto[];
}

export class AdviceEntryDto {
  @ApiProperty({ description: '条目内部 ID' })
  id!: string;

  @ApiProperty({ description: '可读稳定 code（AI 白名单校验用）', example: 'diet_qixu_01' })
  entryCode!: string;

  @ApiProperty({ description: '分区', enum: ADVICE_PARTITIONS })
  partition!: string;

  @ApiProperty({ description: '短标题', example: '可适量选择山药莲子' })
  title!: string;

  @ApiProperty({ description: '建议正文（无品牌/链接/剂量）' })
  body!: string;

  @ApiProperty({ type: [FoodDto] })
  foods!: FoodDto[];

  @ApiProperty({ description: '适用体质（空数组 = 通用）', type: [String] })
  suitableDimensions!: string[];

  @ApiProperty({ description: '同分区排序', example: 0 })
  sortOrder!: number;
}

export class AdvicePartitionDto {
  @ApiProperty({ description: '分区', enum: ADVICE_PARTITIONS })
  partition!: string;

  @ApiProperty({ description: '分区中文名', example: '饮食建议' })
  label!: string;

  @ApiProperty({ type: [AdviceEntryDto] })
  entries!: AdviceEntryDto[];
}

export class AdviceLibraryDto {
  @ApiProperty({ description: '建议库版本', example: '0.1.0' })
  version!: string;

  @ApiProperty({ type: [AdvicePartitionDto] })
  partitions!: AdvicePartitionDto[];
}

export class AdviceVersionDto {
  @ApiProperty({ description: '版本号' })
  version!: string;

  @ApiProperty({ description: '状态', enum: ['draft', 'published'] })
  status!: string;

  @ApiProperty({ description: '备注', type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ description: '条目数', example: 8 })
  entryCount!: number;

  @ApiProperty({ description: '发布时间（ISO8601）', type: String, nullable: true })
  publishedAt!: string | null;
}

export class AdviceVersionListDto {
  @ApiProperty({ type: [AdviceVersionDto] })
  items!: AdviceVersionDto[];
}

export class AdviceVersionDetailDto {
  @ApiProperty({ description: '版本号' })
  version!: string;

  @ApiProperty({ description: '状态', enum: ['draft', 'published'] })
  status!: string;

  @ApiProperty({ type: [AdviceEntryDto] })
  entries!: AdviceEntryDto[];
}

export class AdviceEntryUpdateResponseDto {
  @ApiProperty({ type: AdviceEntryDto, nullable: true })
  before!: AdviceEntryDto | null;

  @ApiProperty({ type: AdviceEntryDto })
  after!: AdviceEntryDto;
}

// ---------- 视图 → DTO 映射（公开与后台控制器共用） ----------

import type {
  AdviceEntryView,
  AdviceLibraryView,
  AdvicePartitionView,
  AdviceVersionView,
} from '../advice.service';

export function toAdviceEntryDto(view: AdviceEntryView): AdviceEntryDto {
  return {
    id: view.id,
    entryCode: view.entryCode,
    partition: view.partition,
    title: view.title,
    body: view.body,
    foods: view.foods.map((food) => ({
      code: food.code,
      name: food.name,
      category: food.category,
    })),
    suitableDimensions: view.suitableDimensions,
    sortOrder: view.sortOrder,
  };
}

export function toAdvicePartitionDto(view: AdvicePartitionView): AdvicePartitionDto {
  return {
    partition: view.partition,
    label: view.label,
    entries: view.entries.map(toAdviceEntryDto),
  };
}

export function toAdviceLibraryDto(view: AdviceLibraryView): AdviceLibraryDto {
  return {
    version: view.version,
    partitions: view.partitions.map(toAdvicePartitionDto),
  };
}

export function toAdviceVersionDto(view: AdviceVersionView): AdviceVersionDto {
  return {
    version: view.version,
    status: view.status,
    note: view.note,
    entryCount: view.entryCount,
    publishedAt: view.publishedAt ? view.publishedAt.toISOString() : null,
  };
}
