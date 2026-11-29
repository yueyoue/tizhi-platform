import { Injectable, NotFoundException } from '@nestjs/common';
import type { AdminRole } from '@prisma/client';
import { ADMIN_ROLES, permissionsOf } from '@tizhi/shared';

import { PrismaService } from '../../common/prisma.service';

export interface RoleAssignmentView {
  userId: string;
  role: AdminRole;
}

export interface RolePolicyView {
  role: AdminRole;
  permissions: readonly string[];
}

/**
 * 后台角色管理（T1.5）。
 *
 * 角色指派本身属于「合规/隐私相关」敏感操作：调用方（控制器）必须写审计并带前后值。
 * 权限位判定不在此处，统一由 RbacGuard 依据 @tizhi/shared 的 ROLE_PERMISSIONS 执行。
 */
@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async findAssignment(userId: string): Promise<RoleAssignmentView | null> {
    const row = await this.prisma.adminAssignment.findUnique({ where: { userId } });
    return row ? { userId: row.userId, role: row.role } : null;
  }

  /** 指派/变更/撤销（role=null）后台角色；目标用户必须存在且未注销 */
  async setRole(
    targetUserId: string,
    role: AdminRole | null,
    grantedBy: string,
  ): Promise<RoleAssignmentView | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, deletedAt: true },
    });
    if (!user || user.deletedAt) {
      throw new NotFoundException('用户不存在或已注销');
    }
    if (role === null) {
      await this.prisma.adminAssignment.deleteMany({ where: { userId: targetUserId } });
      return null;
    }
    const saved = await this.prisma.adminAssignment.upsert({
      where: { userId: targetUserId },
      update: { role, grantedBy },
      create: { userId: targetUserId, role, grantedBy },
    });
    return { userId: saved.userId, role: saved.role };
  }

  /** 角色权限目录（后台权限页与菜单直接复用同一份矩阵） */
  listRolePolicies(): RolePolicyView[] {
    return ADMIN_ROLES.map((role) => ({ role, permissions: permissionsOf(role) }));
  }
}
