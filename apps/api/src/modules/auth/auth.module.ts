import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { authTokenSecret } from '../../config/env';
import { AccountCoreModule } from '../account/account-core.module';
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
 * T1.4 起登录前校验账号是否处于注销流程（AccountService.assertLoginAllowed）。
 */
@Module({
  imports: [AccountCoreModule],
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
  // 供其他模块复用登录态守卫与短信验码（T1.3 守卫 / T1.4 注销撤回）
  exports: [TokenService, AccessTokenGuard, SmsService],
})
export class AuthModule {}
