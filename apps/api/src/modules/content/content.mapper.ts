import type { Content, ContentVersion, FeatureSwitch } from '@prisma/client';

import { ContentDto, ContentVersionDto, FeatureSwitchDto } from './dto/content.dto';

export function toContentDto(content: Content): ContentDto {
  return {
    id: content.id,
    contentNo: content.contentNo,
    category: content.category,
    title: content.title,
    summary: content.summary,
    body: content.body,
    coverKey: content.coverKey,
    status: content.status,
    version: content.version,
    rejectReason: content.rejectReason,
    publishedAt: content.publishedAt ? content.publishedAt.toISOString() : null,
    createdAt: content.createdAt.toISOString(),
  };
}

export function toVersionDto(version: ContentVersion): ContentVersionDto {
  return {
    id: version.id,
    version: version.version,
    title: version.title,
    summary: version.summary,
    body: version.body,
    authorId: version.authorId,
    reviewerId: version.reviewerId,
    note: version.note,
    createdAt: version.createdAt.toISOString(),
  };
}

export function toSwitchDto(item: FeatureSwitch): FeatureSwitchDto {
  return {
    key: item.key,
    enabled: item.enabled,
    updatedAt: item.updatedAt.toISOString(),
  };
}
