import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { ComplianceService } from './compliance.service';

/**
 * 合规判定内核（T5.1）：只提供 `ComplianceService`，不依赖后台/认证模块。
 *
 * 拆出这一层是为了让 AI 网关等内部调用方复用同一份判定与命中留痕，同时避免
 * `AiModule → ComplianceModule → AdminModule → AiModule` 的循环依赖。
 */
@Module({
  providers: [PrismaService, ComplianceService],
  exports: [ComplianceService],
})
export class ComplianceCoreModule {}
