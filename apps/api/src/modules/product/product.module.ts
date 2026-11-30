import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { ComplianceModule } from '../compliance/compliance.module';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { MinioObjectStorage, OBJECT_STORAGE } from './storage.service';

/**
 * 商品与 SKU（T3.1）。
 * 对象存储以令牌注入：e2e/单测可换内存实现，生产与 CI 用 MinIO/S3 兼容实现。
 * 合规引擎复用 ComplianceModule（S5：文案写入即校验，不再各自维护词表）。
 */
@Module({
  imports: [AuthModule, AdminModule, ComplianceModule],
  controllers: [ProductController],
  providers: [
    PrismaService,
    ProductService,
    { provide: OBJECT_STORAGE, useClass: MinioObjectStorage },
  ],
  exports: [ProductService],
})
export class ProductModule {}
