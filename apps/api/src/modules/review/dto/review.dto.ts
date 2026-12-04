import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

/**
 * 评价写入只收评价本身字段：订单/商品归属由服务端按登录态与订单项校验，
 * 评分限定 1–5，正文长度限定，客户端自带的 userId / rating 越界字段不会透传（S1）。
 */
export const createReviewSchema = z.object({
  orderId: z.string().trim().min(1, '订单号必填'),
  productId: z.string().trim().min(1, '商品编号必填'),
  rating: z.number().int().min(1, '评分最低 1 星').max(5, '评分最高 5 星'),
  content: z.string().trim().min(5, '评价至少 5 个字').max(500, '评价最多 500 个字'),
});

/** 商家回复：同样过合规引擎 review_reply 场景，命中即拒 */
export const replyReviewSchema = z.object({
  reply: z.string().trim().min(2, '回复至少 2 个字').max(500, '回复最多 500 个字'),
});

export const hideReviewSchema = z.object({
  hidden: z.boolean(),
});

export function parseCreateReviewBody(body: unknown): z.infer<typeof createReviewSchema> {
  const parsed = createReviewSchema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export function parseReplyBody(body: unknown): z.infer<typeof replyReviewSchema> {
  const parsed = replyReviewSchema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

export function parseHideBody(body: unknown): z.infer<typeof hideReviewSchema> {
  const parsed = hideReviewSchema.safeParse(body ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new BadRequestException(`${first.path.join('.') || 'body'}：${first.message}`);
  }
  return parsed.data;
}

/** 前台列表不暴露用户内部 id；后台列表额外带 userId 供运营核查 */
export class ReviewDto {
  @ApiProperty() id!: string;
  @ApiProperty() reviewNo!: string;
  @ApiProperty() orderId!: string;
  @ApiProperty() productId!: string;
  @ApiProperty() productTitle!: string;
  @ApiProperty({ description: '评分 1–5' }) rating!: number;
  @ApiProperty() content!: string;
  @ApiPropertyOptional() reply?: string | null;
  @ApiPropertyOptional() replyBy?: string | null;
  @ApiPropertyOptional() replyAt?: string | null;
  @ApiProperty() hidden!: boolean;
  @ApiProperty() createdAt!: string;
  @ApiPropertyOptional({ description: '仅后台列表返回' }) userId?: string;
}

export class ReviewListDto {
  @ApiProperty({ type: [ReviewDto] }) items!: ReviewDto[];
  @ApiProperty() total!: number;
}
