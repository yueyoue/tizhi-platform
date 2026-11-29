import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { LabelService } from './label.service';
import { ScaleController } from './scale.controller';
import { ScaleService } from './scale.service';

/**
 * 量表配置（T2.1）与标签映射（T2.3）。
 * 题目只读（无写接口）；标签映射有后台写入接口，但部位与短语都限定在枚举/库内。
 * AdminModule 复用这两个服务做后台查看与映射维护。
 */
@Module({
  controllers: [ScaleController],
  providers: [PrismaService, ScaleService, LabelService],
  exports: [ScaleService, LabelService],
})
export class ScaleModule {}
