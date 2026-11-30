import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

const phoneSchema = z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确');
const deviceIdSchema = z.string().min(1, 'deviceId 必填').max(128, 'deviceId 过长');

export const sendSmsBodySchema = z.object({ phone: phoneSchema });
/** 演示登录：手机号可选（默认演示号），仅用于 DEMO_LOGIN_ENABLED=true 的环境 */
export const demoLoginBodySchema = z.object({
  phone: phoneSchema.default('13900000000'),
  deviceId: deviceIdSchema,
});

export const smsLoginBodySchema = z.object({
  phone: phoneSchema,
  code: z.string().regex(/^\d{6}$/, '验证码为 6 位数字'),
  deviceId: deviceIdSchema,
});
export const refreshTokenBodySchema = z.object({
  refreshToken: z.string().min(1, 'refreshToken 必填'),
  deviceId: deviceIdSchema,
});
export const logoutBodySchema = z.object({ refreshToken: z.string().min(1, 'refreshToken 必填') });

export type SendSmsBody = z.infer<typeof sendSmsBodySchema>;
export type SmsLoginBody = z.infer<typeof smsLoginBodySchema>;
export type RefreshTokenBody = z.infer<typeof refreshTokenBodySchema>;
export type LogoutBody = z.infer<typeof logoutBodySchema>;

/** zod 解析请求体，失败抛 400（统一错误体 VALIDATION_ERROR） */
export function parseBody<S extends z.ZodTypeAny>(schema: S, body: unknown): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  }
  return result.data;
}

export class SendSmsResponseDto {
  @ApiProperty({ description: '是否受理成功', example: true })
  ok!: boolean;
}

export class TokenPairDto {
  @ApiProperty({ description: '访问令牌（Bearer）' })
  accessToken!: string;

  @ApiProperty({ description: '刷新令牌（仅存哈希；设备绑定）' })
  refreshToken!: string;

  @ApiProperty({ description: 'access token 有效期（秒）' })
  expiresIn!: number;
}

export class SmsLoginResponseDto extends TokenPairDto {
  @ApiProperty({ description: '内部用户 ID（user_id，非手机号）' })
  userId!: string;
}

export class LogoutResponseDto {
  @ApiProperty({ description: '是否已撤销会话', example: true })
  ok!: boolean;
}

export class MeResponseDto {
  @ApiProperty({ description: '内部用户 ID' })
  userId!: string;

  @ApiProperty({ description: '会话 ID' })
  sessionId!: string;
}
