import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AccountService } from './account.service';

/**
 * 账号权利核心（T1.4）：只依赖 Prisma，不依赖认证模块。
 * 拆分目的：AuthModule 需要登录准入校验（AccountService），而 AccountModule 又需要
 * AuthModule 的守卫与短信验码；把 AccountService 放进无依赖的核心模块即可避免循环依赖。
 */
@Module({
  providers: [PrismaService, AccountService],
  exports: [AccountService],
})
export class AccountCoreModule {}
