import type { Review } from '@prisma/client';

import { ReviewDto } from './dto/review.dto';

export function toReviewDto(review: Review, withUser = false): ReviewDto {
  const dto: ReviewDto = {
    id: review.id,
    reviewNo: review.reviewNo,
    orderId: review.orderId,
    productId: review.productId,
    productTitle: review.productTitle,
    rating: review.rating,
    content: review.content,
    reply: review.reply,
    replyBy: review.replyBy,
    replyAt: review.replyAt ? review.replyAt.toISOString() : null,
    hidden: review.hidden,
    createdAt: review.createdAt.toISOString(),
  };
  if (withUser) {
    dto.userId = review.userId;
  }
  return dto;
}
