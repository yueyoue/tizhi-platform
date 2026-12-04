import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AdminModule } from '../admin/admin.module';
import { AuthModule } from '../auth/auth.module';
import { ComplianceModule } from '../compliance/compliance.module';
import { AdminReviewController } from './admin-review.controller';
import { ProductReviewController, ReviewController } from './review.controller';
import { ReviewService } from './review.service';

/** 商品评价（T3.10）：写入复用 T2.8 合规引擎，后台走 RbacGuard 的 order 权限域。 */
@Module({
  imports: [AuthModule, AdminModule, ComplianceModule],
  controllers: [ReviewController, ProductReviewController, AdminReviewController],
  providers: [PrismaService, ReviewService],
})
export class ReviewModule {}
