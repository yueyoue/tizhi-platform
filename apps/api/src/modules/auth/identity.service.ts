import { Injectable } from '@nestjs/common';
import type { AuthProvider as AuthProviderKind } from '@prisma/client';

import { PrismaService } from '../../common/prisma.service';

/**
 * 身份与账号（DEV_PROGRESS §2.5-1 账号模型解耦）：
 * - user_id 为内部主键，禁止把手机号做唯一主键或外键；
 * - identity(provider, external_id, unionid) 可为同一 user 挂多个外部身份（phone / wxmini / wxmp…）；
 * - unionid 预留：微信开放平台打通 APP / 小程序 / 公众号账号时使用。
 */
@Injectable()
export class IdentityService {
  constructor(private readonly prisma: PrismaService) {}

  /** 凭证兑现：已有 identity 直接返回 user_id，否则自动建号（首次登录） */
  async findOrCreateUser(
    provider: AuthProviderKind,
    externalId: string,
    unionid?: string,
  ): Promise<string> {
    const existing = await this.prisma.identity.findUnique({
      where: { provider_externalId: { provider, externalId } },
    });
    if (existing) {
      if (unionid && !existing.unionid) {
        await this.prisma.identity.update({ where: { id: existing.id }, data: { unionid } });
      }
      return existing.userId;
    }
    const user = await this.prisma.user.create({
      data: { identities: { create: { provider, externalId, unionid } } },
    });
    return user.id;
  }

  /** 给既有用户追加一种身份（如 phone 用户后续绑定 wxmini） */
  async attachIdentity(
    userId: string,
    provider: AuthProviderKind,
    externalId: string,
    unionid?: string,
  ): Promise<void> {
    await this.prisma.identity.create({ data: { userId, provider, externalId, unionid } });
  }
}
