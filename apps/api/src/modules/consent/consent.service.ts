import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import type { AgreementCode } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';

/** 当前生效协议视图 */
export interface AgreementView {
  code: AgreementCode;
  version: string;
  title: string;
  requiresSeparateConsent: boolean;
  effectiveAt: Date;
}

/** 同意状态：已同意 / 同意的是旧版本 / 已撤回 / 从未同意 */
export type ConsentState = 'granted' | 'outdated' | 'revoked' | 'missing';

export interface ConsentStatusView extends AgreementView {
  status: ConsentState;
  consentedVersion: string | null;
  consentedAt: Date | null;
}

/** 同意留痕的端信息（仅记录功能相关字段，不采集无关设备标识） */
export interface ConsentMeta {
  client?: string;
  ip?: string;
  userAgent?: string;
}

export interface GrantItem {
  code: AgreementCode;
  version: string;
}

export interface RevokeResult {
  ok: boolean;
  revoked: number;
}

const HEALTH_DATA: AgreementCode = 'health_data';

/**
 * 协议与同意（T1.3，需求 9.1 / 4.7-3）。
 *
 * 约束：
 * - 协议只增不改：文案变更即新增版本，历史版本留库（报告/同意留痕可回溯）；
 * - 同意逐用户逐版本留痕，撤回只置 revoked_at，不做物理删除；
 * - 健康数据属敏感个人信息，必须单独同意（不与隐私政策打包提交）；
 * - 健康数据判定永远以「当前生效版本」为准，协议升版后旧同意自动视为未同意（outdated）。
 */
@Injectable()
export class ConsentService {
  constructor(private readonly prisma: PrismaService) {}

  /** 当前生效协议：每类取「已生效且 effectiveAt 最新」的一版 */
  async listEffectiveAgreements(now: Date = new Date()): Promise<AgreementView[]> {
    const rows = await this.prisma.agreementVersion.findMany({
      where: { effectiveAt: { lte: now } },
      orderBy: [{ code: 'asc' }, { effectiveAt: 'desc' }],
    });
    const seen = new Set<AgreementCode>();
    const result: AgreementView[] = [];
    for (const row of rows) {
      if (seen.has(row.code)) {
        continue;
      }
      seen.add(row.code);
      result.push({
        code: row.code,
        version: row.version,
        title: row.title,
        requiresSeparateConsent: row.requiresSeparateConsent,
        effectiveAt: row.effectiveAt,
      });
    }
    return result;
  }

  /** 用户逐协议同意状态（客户端据此弹窗） */
  async status(userId: string): Promise<ConsentStatusView[]> {
    const agreements = await this.listEffectiveAgreements();
    const records = await this.prisma.consentRecord.findMany({
      where: { userId },
      orderBy: { grantedAt: 'desc' },
    });

    return agreements.map((agreement) => {
      const active = records.find((r) => r.code === agreement.code && r.revokedAt === null);
      const latest = records.find((r) => r.code === agreement.code);
      let status: ConsentState;
      if (!active) {
        status = latest ? 'revoked' : 'missing';
      } else {
        status = active.version === agreement.version ? 'granted' : 'outdated';
      }
      return {
        ...agreement,
        status,
        consentedVersion: active ? active.version : null,
        consentedAt: active ? active.grantedAt : null,
      };
    });
  }

  /**
   * 授予同意（幂等）：
   * - 健康数据必须单独提交，与其他协议同批提交直接 400；
   * - 提交版本必须等于当前生效版本，否则 409（避免同意到旧文案）；
   * - 同版本重复提交不新增记录；跨版本则先撤回旧记录再新增（历史保留）。
   */
  async grant(
    userId: string,
    items: GrantItem[],
    meta: ConsentMeta = {},
  ): Promise<ConsentStatusView[]> {
    if (items.length === 0) {
      throw new BadRequestException('至少提交一项同意');
    }
    if (new Set(items.map((item) => item.code)).size !== items.length) {
      throw new BadRequestException('同一协议不能在一次请求内重复提交');
    }
    if (items.length > 1 && items.some((item) => item.code === HEALTH_DATA)) {
      throw new BadRequestException('健康数据同意必须单独提交（独立弹窗），不得与其他协议打包');
    }

    const currentByCode = new Map(
      (await this.listEffectiveAgreements()).map((agreement) => [agreement.code, agreement]),
    );
    for (const item of items) {
      const current = currentByCode.get(item.code);
      if (!current) {
        throw new BadRequestException(`协议 ${item.code} 不存在或尚未生效`);
      }
      if (current.version !== item.version) {
        throw new ConflictException(
          `协议 ${item.code} 已更新为 ${current.version}，请刷新后重新确认`,
        );
      }
    }

    const now = new Date();
    for (const item of items) {
      const active = await this.prisma.consentRecord.findFirst({
        where: { userId, code: item.code, revokedAt: null },
      });
      if (active && active.version === item.version) {
        continue;
      }
      if (active) {
        await this.prisma.consentRecord.update({
          where: { id: active.id },
          data: { revokedAt: now },
        });
      }
      await this.prisma.consentRecord.create({
        data: {
          userId,
          code: item.code,
          version: item.version,
          client: meta.client ?? null,
          ip: meta.ip ?? null,
          userAgent: meta.userAgent ?? null,
        },
      });
    }

    return this.status(userId);
  }

  /** 撤回同意：只置 revoked_at（留痕可审计），撤回后依赖该协议的接口立即失效 */
  async revoke(userId: string, code: AgreementCode): Promise<RevokeResult> {
    const result = await this.prisma.consentRecord.updateMany({
      where: { userId, code, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: result.count > 0, revoked: result.count };
  }

  /** 健康数据是否已按当前生效版本单独同意（评测类接口 403 判定依据） */
  async hasHealthConsent(userId: string): Promise<boolean> {
    const health = (await this.listEffectiveAgreements()).find(
      (agreement) => agreement.code === HEALTH_DATA,
    );
    if (!health) {
      // 未配置健康数据协议时一律视为未同意（安全默认，不放行敏感处理）
      return false;
    }
    const active = await this.prisma.consentRecord.findFirst({
      where: { userId, code: HEALTH_DATA, version: health.version, revokedAt: null },
    });
    return active !== null;
  }
}
