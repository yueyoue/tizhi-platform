import { Module } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { AuthModule } from '../auth/auth.module';
import { ScaleModule } from '../scale/scale.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AuditService } from './audit.service';
import { RbacGuard } from './rbac.guard';

/**
 * 后台 RBAC + 审计（T1.5）。
 * 登录态复用 AuthModule（AccessTokenGuard / TokenService）；角色与权限矩阵来自 @tizhi/shared。
 */
@Module({
  imports: [AuthModule, ScaleModule],
  controllers: [AdminController],
  providers: [PrismaService, AdminService, AuditService, RbacGuard],
  exports: [AuditService, RbacGuard],
})
export class AdminModule {}
