import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { authTokenSecret } from '../../config/env';
import { AccessTokenGuard } from './access-token.guard';
import { AuthController } from './auth.controller';
import { SmsAuthProvider } from './auth-provider';
import { IdentityService } from './identity.service';
import { MockSmsProvider, SMS_PROVIDER } from './sms/sms-provider';
import { SmsService } from './sms.service';
import { AUTH_SECRET, TokenService } from './token.service';

/**
 * 账号与登录（T1.1/T1.2）。
 * CI/本地一律 Mock 短信通道（DEV_PROGRESS §3.3）；真实通道到位后只替换 SMS_PROVIDER 绑定。
 */
@Module({
  controllers: [AuthController],
  providers: [
    PrismaService,
    SmsService,
    IdentityService,
    SmsAuthProvider,
    TokenService,
    AccessTokenGuard,
    { provide: SMS_PROVIDER, useClass: MockSmsProvider },
    { provide: AUTH_SECRET, useValue: authTokenSecret() },
  ],
  // 供其他模块复用登录态守卫（T1.3 起的受保护接口：@UseGuards(AccessTokenGuard)）
  exports: [TokenService, AccessTokenGuard],
})
export class AuthModule {}
