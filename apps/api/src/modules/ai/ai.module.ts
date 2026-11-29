import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AiGatewayService } from './ai-gateway.service';
import { AiService } from './ai.service';
import { LLM_PROVIDER, createLlmProvider } from './llm-provider';

/**
 * AI 网关（T2.7，需求 §4.1.7 / §8.1 / §8.2）。
 *
 * 无 controller：AI 只在报告生成内部调用；后台管理接口挂在 AdminController（system/audit 权限 + 审计）。
 * `LLM_PROVIDER` 用工厂注入，e2e 可替换实现；默认 mock（生产启动会拒绝 mock，见 config/env.ts）。
 */
@Module({
  providers: [
    PrismaService,
    AiService,
    AiGatewayService,
    { provide: LLM_PROVIDER, useFactory: createLlmProvider },
  ],
  exports: [AiService, AiGatewayService, LLM_PROVIDER],
})
export class AiModule {}
