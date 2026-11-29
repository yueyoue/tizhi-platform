import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdviceModule } from '../advice/advice.module';
import { AiModule } from '../ai/ai.module';
import { AuthModule } from '../auth/auth.module';
import { ConsentModule } from '../consent/consent.module';
import { ScaleModule } from '../scale/scale.module';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';

/**
 * 报告渲染与快照（T2.6）：结论 + 标签 + 建议 → 服务端 HTML → 只追加快照。
 * 依赖量表/映射（ScaleModule）、建议库（AdviceModule）、登录态（AuthModule）与健康数据同意（ConsentModule）。
 * 后台模板管理接口挂在 AdminController（system:read / system:config）。
 */
@Module({
  imports: [AuthModule, ConsentModule, ScaleModule, AdviceModule, AiModule],
  controllers: [ReportController],
  providers: [PrismaService, ReportService],
  exports: [ReportService],
})
export class ReportModule {}
