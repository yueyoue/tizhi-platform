import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { DeletionRequestStatus } from '@prisma/client';

import { maskPhone } from '../../common/masking';
import { PrismaService } from '../../common/prisma.service';

/** 注销冷却期（天）：期内冻结登录，可用手机验证码自助撤回；需求未定具体天数，先取 7 天 */
export const COOLING_OFF_DAYS = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface DeletionRequestView {
  status: DeletionRequestStatus;
  reason: string | null;
  requestedAt: Date;
  coolingOffUntil: Date;
  cancelledAt: Date | null;
  completedAt: Date | null;
}

/** 本人数据全量导出：sections 按数据域组织，健康/评测域随 T2.4 建表后追加入同一接口 */
export interface AccountExport {
  exportedAt: Date;
  sections: Record<string, unknown>;
}

function pickDeletion(row: DeletionRequestView): DeletionRequestView {
  return {
    status: row.status,
    reason: row.reason,
    requestedAt: row.requestedAt,
    coolingOffUntil: row.coolingOffUntil,
    cancelledAt: row.cancelledAt,
    completedAt: row.completedAt,
  };
}

/**
 * 账号用户权利（T1.4，需求 §9.2 / §6.3 / A13）。
 *
 * 约束：
 * - 查阅、复制 → GET /v1/account/export（本人全量，不含任何令牌哈希）；
 * - 删除/注销 → 申请后立即冻结登录，冷却期（7 天）内可用手机验证码自助撤回；
 * - 到期清理（purgeDueDeletions）删除身份/会话/同意，用户行保留 deletedAt 承接订单外键；
 * - 删除申请须在 15 个工作日内处理完毕：清理动作由定时任务调用本服务的 purge 方法触发。
 */
@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 登录准入（验收：注销后账号不可登录）：
   * - 已清理（deletedAt 非空）→ 403；
   * - 存在待处理注销申请（冷却期内或等待清理）→ 403，可用验证码自助撤回。
   */
  async assertLoginAllowed(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { deletedAt: true },
    });
    if (!user || user.deletedAt) {
      throw new ForbiddenException('账号已注销，无法登录');
    }
    const pending = await this.prisma.deletionRequest.findFirst({
      where: { userId, status: 'pending' },
      orderBy: { requestedAt: 'desc' },
    });
    if (pending) {
      throw new ForbiddenException('账号注销处理中，无法登录；如为误操作请使用注销撤回');
    }
  }

  async requestDeletion(userId: string, reason?: string): Promise<DeletionRequestView> {
    const existing = await this.prisma.deletionRequest.findFirst({
      where: { userId, status: 'pending' },
    });
    if (existing) {
      throw new ConflictException('已存在待处理的注销申请');
    }
    const now = new Date();
    const created = await this.prisma.deletionRequest.create({
      data: {
        userId,
        reason: reason ?? null,
        requestedAt: now,
        coolingOffUntil: new Date(now.getTime() + COOLING_OFF_DAYS * MS_PER_DAY),
      },
    });
    return pickDeletion(created);
  }

  /** 最近一次注销申请（含已撤回/已完成），从未申请返回 null */
  async deletionStatus(userId: string): Promise<DeletionRequestView | null> {
    const latest = await this.prisma.deletionRequest.findFirst({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
    });
    return latest ? pickDeletion(latest) : null;
  }

  async cancelDeletion(userId: string): Promise<{ ok: boolean; coolingOffUntil: Date }> {
    const pending = await this.prisma.deletionRequest.findFirst({
      where: { userId, status: 'pending' },
      orderBy: { requestedAt: 'desc' },
    });
    if (!pending) {
      throw new NotFoundException('没有待处理的注销申请');
    }
    await this.prisma.deletionRequest.update({
      where: { id: pending.id },
      data: { status: 'cancelled', cancelledAt: new Date() },
    });
    return { ok: true, coolingOffUntil: pending.coolingOffUntil };
  }

  /** 手机号 → 内部 user_id（注销撤回用；不创建新用户） */
  async findUserIdByPhone(phone: string): Promise<string | null> {
    const identity = await this.prisma.identity.findUnique({
      where: { provider_externalId: { provider: 'phone', externalId: phone } },
      select: { userId: true },
    });
    return identity ? identity.userId : null;
  }

  /**
   * 导出本人全量数据（查阅/复制权）。
   * 会话域只给设备与时间，不含 refresh 令牌哈希；健康/评测域待 T2.4 建表后追加入 sections。
   */
  async export(userId: string): Promise<AccountExport> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, createdAt: true },
    });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    const [identities, sessions, consents, deletions, assessments, reports, aiInvocations] =
      await Promise.all([
        this.prisma.identity.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
        this.prisma.session.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
        this.prisma.consentRecord.findMany({ where: { userId }, orderBy: { grantedAt: 'asc' } }),
        this.prisma.deletionRequest.findMany({
          where: { userId },
          orderBy: { requestedAt: 'asc' },
        }),
        // T2.4：健康/评测数据域（作答与判定结果），本人导出时必须全量包含
        this.prisma.assessmentSession.findMany({
          where: { userId },
          orderBy: { createdAt: 'asc' },
        }),
        // T2.6：报告快照（含渲染后 HTML 原文），本人导出时必须全量包含
        this.prisma.reportSnapshot.findMany({ where: { userId }, orderBy: { generatedAt: 'asc' } }),
        // T2.7：AI 调用留痕（请求摘要 + 响应原文），本人导出时必须全量包含
        this.prisma.aiInvocation.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      ]);

    return {
      exportedAt: new Date(),
      sections: {
        profile: { id: user.id, createdAt: user.createdAt },
        identities: identities.map((identity) => ({
          provider: identity.provider,
          // T1.6：手机号在服务端脱敏，导出也不回明文（前端/抓包拿不到）
          externalId:
            identity.provider === 'phone' ? maskPhone(identity.externalId) : identity.externalId,
          createdAt: identity.createdAt,
        })),
        sessions: sessions.map((session) => ({
          deviceId: session.deviceId,
          createdAt: session.createdAt,
          expiresAt: session.expiresAt,
          revokedAt: session.revokedAt,
        })),
        consents: consents.map((consent) => ({
          code: consent.code,
          version: consent.version,
          grantedAt: consent.grantedAt,
          revokedAt: consent.revokedAt,
          client: consent.client,
        })),
        deletionRequests: deletions.map(pickDeletion),
        // T2.4：健康/评测域（作答快照 + 判定结果）；注销后随 purge 清理
        assessments: assessments.map((session) => ({
          id: session.id,
          status: session.status,
          versionId: session.versionId,
          answers: session.answers,
          result: session.result,
          createdAt: session.createdAt,
          submittedAt: session.submittedAt,
        })),
        // T2.6：报告快照（四版本号 + 渲染原文），历史报告不可改删
        reports: reports.map((snapshot) => ({
          id: snapshot.id,
          assessmentSessionId: snapshot.assessmentSessionId,
          scaleVersion: snapshot.scaleVersion,
          mappingVersion: snapshot.mappingVersion,
          adviceVersion: snapshot.adviceVersion,
          templateVersion: snapshot.templateVersion,
          conclusion: snapshot.conclusion,
          html: snapshot.html,
          generatedAt: snapshot.generatedAt,
        })),
        // T2.7：AI 调用留痕（请求摘要 + 响应原文；不含手机号与作答明细）
        aiInvocations: aiInvocations.map((invocation) => ({
          id: invocation.id,
          assessmentSessionId: invocation.assessmentSessionId,
          provider: invocation.provider,
          model: invocation.model,
          modelVersion: invocation.modelVersion,
          promptVersion: invocation.promptVersion,
          cacheHit: invocation.cacheHit,
          status: invocation.status,
          reasonCode: invocation.reasonCode,
          latencyMs: invocation.latencyMs,
          responseRaw: invocation.responseRaw,
          validationErrors: invocation.validationErrors,
          createdAt: invocation.createdAt,
        })),
      },
    };
  }

  /**
   * 清理到期注销（由 T5 定时任务调用）：删身份/会话/同意，用户行置 deletedAt。
   * 返回清理数量，供任务日志核对（删除申请须 15 个工作日内处理完毕）。
   */
  async purgeDueDeletions(now: Date = new Date()): Promise<{ purged: number }> {
    const due = await this.prisma.deletionRequest.findMany({
      where: { status: 'pending', coolingOffUntil: { lte: now } },
      select: { id: true, userId: true },
    });
    for (const request of due) {
      await this.prisma.$transaction([
        // T2.7：AI 调用留痕随注销清理（触发器只禁 UPDATE，DELETE 留给本条注销链路）
        this.prisma.aiInvocation.deleteMany({ where: { userId: request.userId } }),
        // T2.6：报告快照随注销清理（触发器只禁 UPDATE，DELETE 留给本条注销链路）
        this.prisma.reportSnapshot.deleteMany({ where: { userId: request.userId } }),
        // T2.4：健康/评测数据随注销清理（§6.3 账号注销后删除健康与评测数据）
        this.prisma.assessmentSession.deleteMany({ where: { userId: request.userId } }),
        this.prisma.session.deleteMany({ where: { userId: request.userId } }),
        this.prisma.consentRecord.deleteMany({ where: { userId: request.userId } }),
        this.prisma.identity.deleteMany({ where: { userId: request.userId } }),
        this.prisma.user.update({ where: { id: request.userId }, data: { deletedAt: now } }),
        this.prisma.deletionRequest.update({
          where: { id: request.id },
          data: { status: 'completed', completedAt: now },
        }),
      ]);
    }
    return { purged: due.length };
  }
}
