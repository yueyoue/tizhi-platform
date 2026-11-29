import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { ScaleController } from './scale.controller';
import { ScaleService } from './scale.service';

/**
 * 量表配置（T2.1）：只读服务，无写接口。
 * AdminModule 复用本服务做后台只读查看（system:read）。
 */
@Module({
  controllers: [ScaleController],
  providers: [PrismaService, ScaleService],
  exports: [ScaleService],
})
export class ScaleModule {}
