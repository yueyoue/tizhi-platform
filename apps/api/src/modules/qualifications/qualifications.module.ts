import { Module } from '@nestjs/common';

import { QualificationsController } from './qualifications.controller';
import { QualificationsService } from './qualifications.service';

/** 关于页资质公示模块：公开只读，无鉴权守卫、无数据库依赖 */
@Module({
  controllers: [QualificationsController],
  providers: [QualificationsService],
  exports: [QualificationsService],
})
export class QualificationsModule {}
