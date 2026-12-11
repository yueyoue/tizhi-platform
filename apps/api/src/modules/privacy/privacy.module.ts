import { Module } from '@nestjs/common';

import { PrivacyPolicyController } from './privacy-policy.controller';
import { PrivacyPolicyService } from './privacy-policy.service';

/** 隐私政策模块：公开只读，无鉴权守卫、无数据库依赖 */
@Module({
  controllers: [PrivacyPolicyController],
  providers: [PrivacyPolicyService],
  exports: [PrivacyPolicyService],
})
export class PrivacyModule {}
