import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

/** 协议类型（与 Prisma AgreementCode 枚举逐值一致） */
export const agreementCodes = ['privacy_policy', 'user_agreement', 'health_data'] as const;
export type AgreementCodeValue = (typeof agreementCodes)[number];

/** 健康数据协议：必须单独同意（§9.1），不得与隐私政策打包勾选 */
export const HEALTH_DATA_CODE: AgreementCodeValue = 'health_data';

/** 同意状态取值（客户端据此决定是否再次弹窗） */
export const consentStates = ['granted', 'outdated', 'revoked', 'missing'] as const;

export const grantConsentBodySchema = z.object({
  items: z
    .array(
      z.object({
        code: z.enum(agreementCodes),
        // 客户端提交"用户实际看到的那一版"，版本过期由服务层返回 409
        version: z.string().min(1, 'version 必填').max(32, 'version 过长'),
      }),
    )
    .min(1, '至少提交一项同意'),
});

export const revokeConsentBodySchema = z.object({ code: z.enum(agreementCodes) });

export type GrantConsentBody = z.infer<typeof grantConsentBodySchema>;
export type RevokeConsentBody = z.infer<typeof revokeConsentBodySchema>;

/** zod 解析请求体，失败抛 400（统一错误体 VALIDATION_ERROR） */
export function parseConsentBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export class AgreementDto {
  @ApiProperty({ description: '协议类型', enum: agreementCodes })
  code!: string;

  @ApiProperty({ description: '版本号', example: '1.0.0' })
  version!: string;

  @ApiProperty({ description: '协议标题', example: '隐私政策' })
  title!: string;

  @ApiProperty({ description: '是否必须单独同意（不得与其他协议打包）', example: false })
  requiresSeparateConsent!: boolean;

  @ApiProperty({ description: '生效时间（ISO8601）', example: '2026-11-29T00:00:00.000Z' })
  effectiveAt!: string;
}

export class AgreementsResponseDto {
  @ApiProperty({ type: [AgreementDto] })
  items!: AgreementDto[];
}

export class ConsentStatusItemDto extends AgreementDto {
  @ApiProperty({ description: '同意状态', enum: consentStates })
  status!: string;

  @ApiProperty({ description: '当前生效的同意版本（未同意为 null）', type: String, nullable: true })
  consentedVersion!: string | null;

  @ApiProperty({ description: '同意时间（ISO8601，未同意为 null）', type: String, nullable: true })
  consentedAt!: string | null;
}

export class ConsentStatusResponseDto {
  @ApiProperty({ type: [ConsentStatusItemDto] })
  items!: ConsentStatusItemDto[];
}

export class RevokeConsentResponseDto {
  @ApiProperty({ description: '是否存在可撤回的同意', example: true })
  ok!: boolean;

  @ApiProperty({ description: '本次撤回的记录数', example: 1 })
  revoked!: number;
}
