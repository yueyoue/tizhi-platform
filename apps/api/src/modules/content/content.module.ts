import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { ComplianceModule } from '../compliance/compliance.module';
import { AdminContentController, AdminFeatureSwitchController } from './admin-content.controller';
import { ContentCategoryController, ContentController } from './content.controller';
import { EventsController, RecommendController } from './recommend.controller';
import { ContentService } from './content.service';

/** 内容与推荐（T4.1–T4.4）：发布流 + 前台 + 推荐埋点 + 四模式开关。 */
@Module({
  imports: [AuthModule, AdminModule, ComplianceModule],
  controllers: [
    ContentController,
    ContentCategoryController,
    RecommendController,
    EventsController,
    AdminContentController,
    AdminFeatureSwitchController,
  ],
  providers: [PrismaService, ContentService],
})
export class ContentModule {}
