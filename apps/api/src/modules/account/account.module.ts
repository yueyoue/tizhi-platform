import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { AccountCoreModule } from './account-core.module';
import { AccountController } from './account.controller';

/** 账号自助权利（T1.4）：导出 / 注销申请 / 撤回注销；守卫与短信验码复用 AuthModule */
@Module({
  imports: [AccountCoreModule, AuthModule],
  controllers: [AccountController],
})
export class AccountModule {}
