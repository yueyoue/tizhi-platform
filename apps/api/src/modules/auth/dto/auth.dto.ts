import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

const phoneSchema = z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确');

export const sendSmsBodySchema = z.object({ phone: phoneSchema });
export const smsLoginBodySchema = z.object({
  phone: phoneSchema,
  code: z.string().regex(/^\d{6}$/, '验证码为 6 位数字'),
});

export type SendSmsBody = z.infer<typeof sendSmsBodySchema>;
export type SmsLoginBody = z.infer<typeof smsLoginBodySchema>;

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

export class SmsLoginResponseDto {
  @ApiProperty({ description: '内部用户 ID（user_id，非手机号）' })
  userId!: string;
}
