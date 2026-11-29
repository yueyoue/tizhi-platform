import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdviceController } from './advice.controller';
import { AdviceService } from './advice.service';

/**
 * 建议条目库（T2.5）：公开只读（结果页/AI 用），后台写接口在 AdminController（system:config）。
 */
@Module({
  controllers: [AdviceController],
  providers: [PrismaService, AdviceService],
  exports: [AdviceService],
})
export class AdviceModule {}
