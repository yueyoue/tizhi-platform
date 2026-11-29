import { Injectable, NotFoundException } from '@nestjs/common';
import type { AdminRole } from '@prisma/client';
import { ADMIN_ROLES, permissionsOf } from '@tizhi/shared';

import { maskPhone } from '../../common/masking';
import { PrismaService } from '../../common/prisma.service';

export interface RoleAssignmentView {
  userId: string;
  role: AdminRole;
}

export interface RolePolicyView {
  role: AdminRole;
  permissions: readonly string[];
}

/** 后台用户列表项（T1.6：基础信息脱敏，手机号只留前 3 后 4） */
export interface AdminUserView {
  userId: string;
  phoneMasked: string | null;
  providers: string[];
  createdAt: Date;
  deleted: boolean;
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

  /**
   * 后台用户列表（T1.6）：只返回基础信息，手机号服务端脱敏（前 3 后 4）。
   * 健康档案内容不在本接口——那需要 health 权限 + 字段级脱敏（随 T2.4 健康数据建表落地）。
   */
  async listUsers(
    query: { limit?: number; offset?: number } = {},
  ): Promise<{ items: AdminUserView[]; total: number }> {
    const take = Math.min(Math.max(query.limit ?? 20, 1), 100);
    const skip = Math.max(query.offset ?? 0, 0);
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take,
        skip,
        select: {
          id: true,
          createdAt: true,
          deletedAt: true,
          identities: { select: { provider: true, externalId: true } },
        },
      }),
      this.prisma.user.count(),
    ]);

    return {
      items: users.map((user) => {
        const phone = user.identities.find((identity) => identity.provider === 'phone');
        return {
          userId: user.id,
          phoneMasked: phone ? maskPhone(phone.externalId) : null,
          providers: user.identities.map((identity) => identity.provider),
          createdAt: user.createdAt,
          deleted: user.deletedAt !== null,
        };
      }),
      total,
    };
  }
}
