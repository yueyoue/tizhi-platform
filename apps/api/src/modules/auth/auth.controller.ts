import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { SmsAuthProvider } from './auth-provider';
import {
  parseBody,
  SendSmsResponseDto,
  sendSmsBodySchema,
  SmsLoginResponseDto,
  smsLoginBodySchema,
} from './dto/auth.dto';
import { SmsService } from './sms.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly sms: SmsService,
    private readonly authProvider: SmsAuthProvider,
  ) {}

  @Post('sms/send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '发送登录验证码（60s 频控 + 单日上限）' })
  @ApiOkResponse({ type: SendSmsResponseDto })
  async sendSms(@Body() body: unknown): Promise<SendSmsResponseDto> {
    const { phone } = parseBody(sendSmsBodySchema, body);
    await this.sms.sendCode(phone);
    return { ok: true };
  }

  @Post('sms/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '短信验证码登录（AuthProvider.verify(凭证) → userId）' })
  @ApiOkResponse({ type: SmsLoginResponseDto })
  async smsLogin(@Body() body: unknown): Promise<SmsLoginResponseDto> {
    const { phone, code } = parseBody(smsLoginBodySchema, body);
    const userId = await this.authProvider.verify({ kind: 'sms', phone, code });
    return { userId };
  }
}
