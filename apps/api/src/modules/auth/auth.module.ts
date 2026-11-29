import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AuthController } from './auth.controller';
import { SmsAuthProvider } from './auth-provider';
import { IdentityService } from './identity.service';
import { MockSmsProvider, SMS_PROVIDER } from './sms/sms-provider';
import { SmsService } from './sms.service';

/**
 * 账号与登录（T1.1）。
 * CI/本地一律 Mock 短信通道（DEV_PROGRESS §3.3）；真实通道到位后只替换 SMS_PROVIDER 绑定。
 */
@Module({
  controllers: [AuthController],
  providers: [
    PrismaService,
    SmsService,
    IdentityService,
    SmsAuthProvider,
    { provide: SMS_PROVIDER, useClass: MockSmsProvider },
  ],
})
export class AuthModule {}
