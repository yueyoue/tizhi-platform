import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { can } from '@tizhi/shared';

import { PrismaService } from '../../common/prisma.service';
import { RequestWithUser } from '../auth/access-token.guard';
import { AuditService } from './audit.service';
import { PERMISSION_METADATA, RequiredPermission } from './require-permission.decorator';

/** 后台请求（在登录态之上附加方法与来源信息，供越权审计留痕） */
export interface AdminRequest extends RequestWithUser {
  method?: string;
  url?: string;
  ip?: string;
  adminRole?: string;
}

/**
 * 后台 RBAC 守卫（T1.5，需求 §6.2 矩阵）。
 *
 * - 必须有登录态（AccessTokenGuard 在前）；
 * - 未分配后台角色 → 403；
 * - 接口标注了 @RequirePermission(resource, action) 时按角色权限位判定 → 403；
 * - 所有 403 都先写一条 denied 审计（actor/角色/动作/资源/方法/路径/IP/UA），再抛错。
 */
@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('缺少登录态');
    }

    const required = this.reflector.getAllAndOverride<RequiredPermission | undefined>(
      PERMISSION_METADATA,
      [context.getHandler(), context.getClass()],
    );
    const assignment = await this.prisma.adminAssignment.findUnique({ where: { userId } });
    const userAgent = req.headers['user-agent'];

    const deny = async (message: string): Promise<never> => {
      await this.audit.record({
        actorId: userId,
        actorRole: assignment ? assignment.role : null,
        action: required ? `${required.resource}.${required.action}` : 'admin.access',
        resource: required ? required.resource : 'system',
        result: 'denied',
        method: req.method ?? 'UNKNOWN',
        path: req.url ?? '',
        ip: req.ip,
        userAgent: typeof userAgent === 'string' ? userAgent : undefined,
      });
      throw new ForbiddenException(message);
    };

    if (!assignment) {
      return deny('未分配后台角色');
    }
    if (required && !can(assignment.role, required.resource, required.action)) {
      return deny('无权访问该资源');
    }

    req.adminRole = assignment.role;
    return true;
  }
}
