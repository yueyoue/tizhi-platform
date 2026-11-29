import { Injectable } from '@nestjs/common';
import type { AuditLog, AuditResult, Prisma } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';

export interface AuditActor {
  actorId: string | null;
  actorRole: string | null;
}

export interface AuditContext {
  method: string;
  path: string;
  ip?: string;
  userAgent?: string;
}

export interface AuditEntry extends AuditActor, AuditContext {
  action: string;
  resource: string;
  resourceId?: string | null;
  result: AuditResult;
  before?: unknown;
  after?: unknown;
}

export interface AuditQuery {
  limit?: number;
  offset?: number;
  resource?: string;
  actorId?: string;
  result?: AuditResult;
}

/**
 * 审计日志（T1.5，需求 §5.1 硬性要求）。
 *
 * 只提供「追加」与「查询」：不提供更新/删除方法，且库表由触发器禁止 UPDATE/DELETE，
 * 双保险确保日志不可删、可导出（导出复用人读接口的筛选参数）。
 */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /** 追加一条审计记录（失败即抛错：宁可让业务失败，也不留无痕操作） */
  async record(entry: AuditEntry): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorId: entry.actorId,
        actorRole: entry.actorRole,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId ?? null,
        result: entry.result,
        method: entry.method,
        path: entry.path,
        ip: entry.ip ?? null,
        userAgent: entry.userAgent ?? null,
        before: entry.before === undefined ? undefined : (entry.before as Prisma.InputJsonValue),
        after: entry.after === undefined ? undefined : (entry.after as Prisma.InputJsonValue),
      },
    });
  }

  async list(query: AuditQuery = {}): Promise<{ items: AuditLog[]; total: number }> {
    const where: Prisma.AuditLogWhereInput = {
      ...(query.resource ? { resource: query.resource } : {}),
      ...(query.actorId ? { actorId: query.actorId } : {}),
      ...(query.result ? { result: query.result } : {}),
    };
    const take = Math.min(Math.max(query.limit ?? 50, 1), 200);
    const skip = Math.max(query.offset ?? 0, 0);
    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { items, total };
  }
}
