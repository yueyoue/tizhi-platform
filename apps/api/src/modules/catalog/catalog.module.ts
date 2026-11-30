import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { ComplianceModule } from '../compliance/compliance.module';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';

/**
 * 分类与客观属性标签（T3.2）。
 * 合规引擎复用 ComplianceModule（S5：标签/分类名称写入即校验），审计复用 AdminModule。
 */
@Module({
  imports: [AuthModule, AdminModule, ComplianceModule],
  controllers: [CatalogController],
  providers: [PrismaService, CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
