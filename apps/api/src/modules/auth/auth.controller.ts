import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { loadEnv } from '../../config/env';
import { AccountService } from '../account/account.service';
import { AccessTokenGuard } from './access-token.guard';
import { SmsAuthProvider } from './auth-provider';
import { AuthUser } from './current-user.decorator';
import {
  demoLoginBodySchema,
  logoutBodySchema,
  LogoutResponseDto,
  MeResponseDto,
  parseBody,
  refreshTokenBodySchema,
  SendSmsResponseDto,
  sendSmsBodySchema,
  SmsLoginResponseDto,
  smsLoginBodySchema,
  TokenPairDto,
} from './dto/auth.dto';
import { IdentityService } from './identity.service';
import { SmsService } from './sms.service';
import { TokenService } from './token.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly sms: SmsService,
    private readonly authProvider: SmsAuthProvider,
    private readonly tokens: TokenService,
    private readonly accounts: AccountService,
    private readonly identities: IdentityService,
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
  @ApiOperation({ summary: '短信验证码登录（AuthProvider.verify(凭证) → userId + 会话令牌）' })
  @ApiOkResponse({ type: SmsLoginResponseDto })
  async smsLogin(@Body() body: unknown): Promise<SmsLoginResponseDto> {
    const { phone, code, deviceId } = parseBody(smsLoginBodySchema, body);
    const userId = await this.authProvider.verify({ kind: 'sms', phone, code });
    // 注销后不可登录（T1.4）：已清理或存在待处理注销申请一律 403
    await this.accounts.assertLoginAllowed(userId);
    const tokens = await this.tokens.createSession(userId, deviceId);
    return { userId, ...tokens };
  }

  @Post('demo-login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '演示账号直达登录（免短信；仅 DEMO_LOGIN_ENABLED=true 时可用，生产禁用）',
  })
  @ApiOkResponse({ type: SmsLoginResponseDto })
  async demoLogin(@Body() body: unknown): Promise<SmsLoginResponseDto> {
    if (!loadEnv().DEMO_LOGIN_ENABLED) {
      // 未开启时按不存在处理，避免暴露演示入口
      throw new NotFoundException('演示登录未开启');
    }
    const { phone, deviceId } = parseBody(demoLoginBodySchema, body);
    const userId = await this.identities.findOrCreateUser('phone', phone);
    await this.accounts.assertLoginAllowed(userId);
    const tokens = await this.tokens.createSession(userId, deviceId);
    return { userId, ...tokens };
  }

  @Post('token/refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '刷新令牌（设备绑定；refresh 轮换）' })
  @ApiOkResponse({ type: TokenPairDto })
  async refresh(@Body() body: unknown): Promise<TokenPairDto> {
    const { refreshToken, deviceId } = parseBody(refreshTokenBodySchema, body);
    return this.tokens.refresh(refreshToken, deviceId);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '登出：撤销会话，旧 access / refresh 一律失效' })
  @ApiOkResponse({ type: LogoutResponseDto })
  async logout(@Body() body: unknown): Promise<LogoutResponseDto> {
    const { refreshToken } = parseBody(logoutBodySchema, body);
    await this.tokens.revoke(refreshToken);
    return { ok: true };
  }

  @Get('me')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '当前登录用户（演示 access 校验；撤销后旧 token 失效）' })
  @ApiOkResponse({ type: MeResponseDto })
  me(@AuthUser() user: { userId: string; sessionId: string }): MeResponseDto {
    return { userId: user.userId, sessionId: user.sessionId };
  }
}
