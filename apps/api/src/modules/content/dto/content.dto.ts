import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const CONTENT_CATEGORIES = ['constitution', 'ingredient', 'season', 'lifestyle'] as const;
export const CONTENT_STATUSES = ['draft', 'review', 'published', 'rejected'] as const;
export const TRACKING_EVENT_TYPES = ['view', 'click', 'order'] as const;
export const RECOMMEND_SCENES = ['home', 'report', 'content'] as const;

/** 模式开关（T4.4，需求 §4.5）：模式 1/2 默认关，模式 3/4 默认开；四者独立可全关 */
export const FEATURE_SWITCH_DEFAULTS: Record<string, boolean> = {
  mode1_report_ingredient_entry: false,
  mode2_report_inline_links: false,
  mode3_content_goods: true,
  mode4_home_guess_you_like: true,
};

export const FEATURE_SWITCH_KEYS = Object.keys(FEATURE_SWITCH_DEFAULTS);

/**
 * 内容写入（T4.1）：标题/摘要/正文全部过 T2.8 `content` 场景合规预检。
 * 作者/审核人/版本由服务端从登录态与流程阶段写入，客户端不能自带（S1）。
 */
export const contentCreateSchema = z.object({
  category: z.enum(CONTENT_CATEGORIES),
  title: z.string().trim().min(5, '标题至少 5 个字').max(80),
  summary: z.string().trim().min(10, '摘要至少 10 个字').max(200),
  body: z.string().trim().min(50, '正文至少 50 个字').max(5000),
  coverKey: z.string().trim().max(200).optional(),
});

export const contentReviewSchema = z
  .object({
    action: z.enum(['approve', 'reject']),
    reason: z.string().trim().max(200).optional(),
  })
  .refine((value) => value.action !== 'reject' || Boolean(value.reason), {
    message: '驳回内容需填写原因',
    path: ['reason'],
  });

export const featureSwitchSchema = z.object({
  enabled: z.boolean(),
});

export const trackEventSchema = z.object({
  eventType: z.enum(TRACKING_EVENT_TYPES),
  targetType: z.enum(['product', 'content']),
  targetId: z.string().trim().min(1).max(64),
  clientType: z.string().trim().min(2).max(20).optional(),
});

export function parseContentBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export class ContentDto {
  @ApiProperty() id!: string;
  @ApiProperty() contentNo!: string;
  @ApiProperty({ enum: CONTENT_CATEGORIES }) category!: string;
  @ApiProperty() title!: string;
  @ApiProperty() summary!: string;
  @ApiProperty() body!: string;
  @ApiPropertyOptional() coverKey?: string | null;
  @ApiProperty({ enum: CONTENT_STATUSES }) status!: string;
  @ApiProperty() version!: number;
  @ApiPropertyOptional() rejectReason?: string | null;
  @ApiPropertyOptional() publishedAt?: string | null;
  @ApiProperty() createdAt!: string;
}

export class ContentListDto {
  @ApiProperty({ type: [ContentDto] }) items!: ContentDto[];
  @ApiProperty() total!: number;
}

export class ContentVersionDto {
  @ApiProperty() id!: string;
  @ApiProperty() version!: number;
  @ApiProperty() title!: string;
  @ApiProperty() summary!: string;
  @ApiProperty() body!: string;
  @ApiProperty() authorId!: string;
  @ApiPropertyOptional() reviewerId?: string | null;
  @ApiPropertyOptional() note?: string | null;
  @ApiProperty() createdAt!: string;
}

export class ContentVersionListDto {
  @ApiProperty({ type: [ContentVersionDto] }) items!: ContentVersionDto[];
  @ApiProperty() total!: number;
}

export class ProductCardDto {
  @ApiProperty() productId!: string;
  @ApiProperty({ description: '只显示商品名、规格、价格，不带功效话术' }) title!: string;
  @ApiPropertyOptional() spec?: string | null;
  @ApiProperty() priceCents!: number;
}

export class RecommendationDto {
  @ApiProperty({ enum: RECOMMEND_SCENES }) scene!: string;
  @ApiProperty({ description: '模式 1：报告底部食材清单文字入口，不含商品卡片' })
  ingredientListEntry!: boolean;
  @ApiProperty({ type: [ProductCardDto] }) items!: ProductCardDto[];
}

export class FeatureSwitchDto {
  @ApiProperty() key!: string;
  @ApiProperty() enabled!: boolean;
  @ApiProperty() updatedAt!: string;
}

export class FeatureSwitchListDto {
  @ApiProperty({ type: [FeatureSwitchDto] }) items!: FeatureSwitchDto[];
}
