import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { MinioObjectStorage, OBJECT_STORAGE } from '../product/storage.service';
import { StorefrontController } from './storefront.controller';
import { StorefrontService } from './storefront.service';

/**
 * 前台商品浏览（T3.11-A）：公开只读，无登录守卫。
 * 图片签名与后台共用 ObjectStorage 实现；测试可替换为内存实现。
 */
@Module({
  controllers: [StorefrontController],
  providers: [
    PrismaService,
    StorefrontService,
    { provide: OBJECT_STORAGE, useClass: MinioObjectStorage },
  ],
})
export class StorefrontModule {}
