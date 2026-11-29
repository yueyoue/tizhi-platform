import { BadRequestException, ConflictException } from '@nestjs/common';
import type { AgreementCode } from '@prisma/client';

import type { PrismaService } from '../../common/prisma.service';
import { ConsentService } from './consent.service';

interface AgreementRow {
  code: AgreementCode;
  version: string;
  title: string;
  requiresSeparateConsent: boolean;
  effectiveAt: Date;
}

interface ConsentRow {
  id: string;
  userId: string;
  code: AgreementCode;
  version: string;
  grantedAt: Date;
  revokedAt: Date | null;
  client: string | null;
  ip: string | null;
  userAgent: string | null;
}

const BASE_TIME = new Date('2026-11-29T00:00:00.000Z');

/** Prisma/PG 枚举的声明顺序（排序依据，非字母序） */
const CODE_ORDER: AgreementCode[] = ['privacy_policy', 'user_agreement', 'health_data'];

function agreement(code: AgreementCode, version: string, effectiveAt = BASE_TIME): AgreementRow {
  return {
    code,
    version,
    title: `${code} ${version}`,
    requiresSeparateConsent: code === 'health_data',
    effectiveAt,
  };
}

/** 内存版 Prisma 桩：只实现 ConsentService 用到的查询，便于纯逻辑用例 */
function makePrisma(agreements: AgreementRow[]): { prisma: PrismaService; records: ConsentRow[] } {
  const records: ConsentRow[] = [];
  const fake = {
    agreementVersion: {
      // 与真实查询一致：按枚举声明顺序、effectiveAt 降序（同一协议最新版本在前）
      // 注意 PG 枚举按声明顺序排序，不是字母序（health_data 在最后）
      findMany: jest.fn(async () =>
        [...agreements].sort((a, b) =>
          a.code === b.code
            ? b.effectiveAt.getTime() - a.effectiveAt.getTime()
            : CODE_ORDER.indexOf(a.code) - CODE_ORDER.indexOf(b.code),
        ),
      ),
    },
    consentRecord: {
      findMany: jest.fn(async (args: { where: { userId: string } }) =>
        records
          .filter((record) => record.userId === args.where.userId)
          .sort((a, b) => b.grantedAt.getTime() - a.grantedAt.getTime()),
      ),
      findFirst: jest.fn(
        async (args: { where: { userId: string; code: AgreementCode; version?: string } }) =>
          records.find(
            (record) =>
              record.userId === args.where.userId &&
              record.code === args.where.code &&
              record.revokedAt === null &&
              (args.where.version === undefined || record.version === args.where.version),
          ) ?? null,
      ),
      create: jest.fn(
        async (args: { data: Omit<ConsentRow, 'id' | 'grantedAt' | 'revokedAt'> }) => {
          const row: ConsentRow = {
            id: `c${records.length + 1}`,
            grantedAt: new Date(BASE_TIME.getTime() + records.length),
            revokedAt: null,
            ...args.data,
          };
          records.push(row);
          return row;
        },
      ),
      update: jest.fn(async (args: { where: { id: string }; data: Partial<ConsentRow> }) => {
        const row = records.find((record) => record.id === args.where.id);
        if (!row) {
          throw new Error('record not found');
        }
        Object.assign(row, args.data);
        return row;
      }),
      updateMany: jest.fn(
        async (args: {
          where: { userId: string; code: AgreementCode };
          data: Partial<ConsentRow>;
        }) => {
          const hits = records.filter(
            (record) =>
              record.userId === args.where.userId &&
              record.code === args.where.code &&
              record.revokedAt === null,
          );
          for (const hit of hits) {
            Object.assign(hit, args.data);
          }
          return { count: hits.length };
        },
      ),
    },
  };
  return { prisma: fake as unknown as PrismaService, records };
}

const BASE_AGREEMENTS = [
  agreement('privacy_policy', '1.0.0'),
  agreement('user_agreement', '1.0.0'),
  agreement('health_data', '1.0.0'),
];

describe('ConsentService（T1.3 协议与同意）', () => {
  it('listEffectiveAgreements：同一协议只返回最新生效版本', async () => {
    const newer = agreement('privacy_policy', '1.0.1', new Date(BASE_TIME.getTime() + 1000));
    const { prisma } = makePrisma([...BASE_AGREEMENTS, newer]);
    const service = new ConsentService(prisma);

    const list = await service.listEffectiveAgreements();
    expect(list.map((item) => `${item.code}@${item.version}`)).toEqual([
      'privacy_policy@1.0.1',
      'user_agreement@1.0.0',
      'health_data@1.0.0',
    ]);
  });

  it('status：missing → granted → outdated → revoked 全状态流转', async () => {
    const { prisma, records } = makePrisma(BASE_AGREEMENTS);
    const service = new ConsentService(prisma);

    expect((await service.status('u1')).map((item) => item.status)).toEqual([
      'missing',
      'missing',
      'missing',
    ]);

    await service.grant('u1', [{ code: 'privacy_policy', version: '1.0.0' }]);
    let status = await service.status('u1');
    expect(status[0].status).toBe('granted');
    expect(status[0].consentedVersion).toBe('1.0.0');
    expect(status[0].consentedAt).toBeInstanceOf(Date);

    // 同意的是旧版本（协议升版后未重新同意）
    records[0].version = '0.9.0';
    status = await service.status('u1');
    expect(status[0].status).toBe('outdated');

    records[0].version = '1.0.0';
    await service.revoke('u1', 'privacy_policy');
    status = await service.status('u1');
    expect(status[0].status).toBe('revoked');
    expect(status[0].consentedVersion).toBeNull();
  });

  it('grant：健康数据必须单独提交，与其他协议打包 → 400', async () => {
    const { prisma, records } = makePrisma(BASE_AGREEMENTS);
    const service = new ConsentService(prisma);

    await expect(
      service.grant('u1', [
        { code: 'privacy_policy', version: '1.0.0' },
        { code: 'health_data', version: '1.0.0' },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(records).toHaveLength(0);

    // 单独提交则放行
    await service.grant('u1', [{ code: 'health_data', version: '1.0.0' }]);
    expect(records).toHaveLength(1);
  });

  it('grant：同一请求内重复协议 / 空清单 / 未生效协议 → 400', async () => {
    const onlyTwo = makePrisma([
      agreement('privacy_policy', '1.0.0'),
      agreement('health_data', '1.0.0'),
    ]);
    const service = new ConsentService(onlyTwo.prisma);

    await expect(service.grant('u1', [])).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.grant('u1', [
        { code: 'privacy_policy', version: '1.0.0' },
        { code: 'privacy_policy', version: '1.0.0' },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.grant('u1', [{ code: 'user_agreement', version: '1.0.0' }]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('grant：版本与当前生效版本不一致 → 409', async () => {
    const { prisma } = makePrisma(BASE_AGREEMENTS);
    const service = new ConsentService(prisma);
    await expect(
      service.grant('u1', [{ code: 'privacy_policy', version: '0.9.0' }]),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('grant：同版本重复提交幂等，不新增记录', async () => {
    const { prisma, records } = makePrisma(BASE_AGREEMENTS);
    const service = new ConsentService(prisma);

    await service.grant('u1', [{ code: 'privacy_policy', version: '1.0.0' }], {
      client: 'android',
      ip: '127.0.0.1',
      userAgent: 'jest',
    });
    await service.grant('u1', [{ code: 'privacy_policy', version: '1.0.0' }]);

    expect(records).toHaveLength(1);
    expect(records[0].client).toBe('android');
  });

  it('grant：协议升版后重新同意 → 旧记录置撤回、另存新记录（历史不删）', async () => {
    const agreements = [...BASE_AGREEMENTS];
    const { prisma, records } = makePrisma(agreements);
    const service = new ConsentService(prisma);

    await service.grant('u1', [{ code: 'privacy_policy', version: '1.0.0' }]);
    agreements.push(agreement('privacy_policy', '1.0.1', new Date(BASE_TIME.getTime() + 1000)));

    await expect(
      service.grant('u1', [{ code: 'privacy_policy', version: '1.0.0' }]),
    ).rejects.toBeInstanceOf(ConflictException);

    await service.grant('u1', [{ code: 'privacy_policy', version: '1.0.1' }]);
    expect(records).toHaveLength(2);
    expect(records[0].revokedAt).not.toBeNull();
    expect(records[1].revokedAt).toBeNull();
    expect(records[1].version).toBe('1.0.1');
  });

  it('revoke：无生效同意时返回 ok=false 且计数为 0', async () => {
    const { prisma } = makePrisma(BASE_AGREEMENTS);
    const service = new ConsentService(prisma);
    await expect(service.revoke('u1', 'privacy_policy')).resolves.toEqual({
      ok: false,
      revoked: 0,
    });
  });

  it('hasHealthConsent：未同意 false、单独同意 true、撤回后 false', async () => {
    const { prisma } = makePrisma(BASE_AGREEMENTS);
    const service = new ConsentService(prisma);

    await expect(service.hasHealthConsent('u1')).resolves.toBe(false);
    await service.grant('u1', [{ code: 'health_data', version: '1.0.0' }]);
    await expect(service.hasHealthConsent('u1')).resolves.toBe(true);
    await service.revoke('u1', 'health_data');
    await expect(service.hasHealthConsent('u1')).resolves.toBe(false);
  });

  it('hasHealthConsent：未配置健康数据协议时按未同意处理（安全默认）', async () => {
    const { prisma } = makePrisma([agreement('privacy_policy', '1.0.0')]);
    const service = new ConsentService(prisma);
    await expect(service.hasHealthConsent('u1')).resolves.toBe(false);
  });
});
