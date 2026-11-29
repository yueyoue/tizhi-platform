import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';

/** 签名密钥注入令牌（取自 env.AUTH_TOKEN_SECRET，见 auth.module） */
export const AUTH_SECRET = 'AUTH_SECRET';

/** access token 有效期（秒） */
export const ACCESS_TTL_SECONDS = 2 * 3600;
/** refresh token 有效期（秒） */
export const REFRESH_TTL_SECONDS = 30 * 24 * 3600;

interface AccessClaims {
  readonly sub: string; // user_id
  readonly sid: string; // session_id
  readonly exp: number; // 过期时间（秒）
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function hmac(data: string, secret: string): string {
  return createHmac('sha256', secret).update(data).digest('base64url');
}

/**
 * 签发 access token（HMAC-SHA256 签名，无第三方依赖）。
 * 纯函数便于测试注入过期时间；格式 header.payload.signature。
 */
export function signToken(
  claims: Omit<AccessClaims, 'exp'>,
  secret: string,
  ttlSeconds: number,
): string {
  const payload: AccessClaims = {
    ...claims,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = `${b64url(JSON.stringify({ alg: 'HS256', typ: 'TOK' }))}.${b64url(JSON.stringify(payload))}`;
  return `${body}.${hmac(body, secret)}`;
}

/** 校验并解析 access token：签名不符/被篡改/过期均返回 null */
export function verifyToken(token: string, secret: string): AccessClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  const body = `${parts[0]}.${parts[1]}`;
  const expected = hmac(body, secret);
  const actual = parts[2];
  if (expected.length !== actual.length) {
    return null;
  }
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(actual))) {
    return null;
  }
  try {
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString()) as AccessClaims;
    if (typeof claims.exp !== 'number' || claims.exp < Date.now() / 1000) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(AUTH_SECRET) private readonly secret: string,
  ) {}

  /** 登录建会话：refresh 凭证随机生成、只存哈希；绑定设备 */
  async createSession(userId: string, deviceId: string): Promise<TokenPair> {
    const refreshToken = randomBytes(32).toString('base64url');
    const session = await this.prisma.session.create({
      data: {
        userId,
        deviceId,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
      },
    });
    return {
      accessToken: signToken({ sub: userId, sid: session.id }, this.secret, ACCESS_TTL_SECONDS),
      refreshToken,
      expiresIn: ACCESS_TTL_SECONDS,
    };
  }

  /** 刷新：校验 refresh（哈希匹配 + 未撤销 + 未过期 + 设备一致）→ 轮换 refresh 并发新 access */
  async refresh(refreshToken: string, deviceId: string): Promise<TokenPair> {
    const session = await this.prisma.session.findFirst({
      where: { refreshTokenHash: hashToken(refreshToken), revokedAt: null },
    });
    if (!session || session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('refresh token 无效或已过期');
    }
    if (session.deviceId !== deviceId) {
      throw new UnauthorizedException('设备不匹配');
    }
    const newRefresh = randomBytes(32).toString('base64url');
    await this.prisma.session.update({
      where: { id: session.id },
      data: { refreshTokenHash: hashToken(newRefresh) },
    });
    return {
      accessToken: signToken(
        { sub: session.userId, sid: session.id },
        this.secret,
        ACCESS_TTL_SECONDS,
      ),
      refreshToken: newRefresh,
      expiresIn: ACCESS_TTL_SECONDS,
    };
  }

  /** 登出：撤销会话，旧 access / refresh 一律失效 */
  async revoke(refreshToken: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { refreshTokenHash: hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** 校验 access token：签名与过期校验后仍需会话未撤销（撤销即失效） */
  async validateAccessToken(token: string): Promise<{ userId: string; sessionId: string }> {
    const claims = verifyToken(token, this.secret);
    if (!claims) {
      throw new UnauthorizedException('access token 无效或已过期');
    }
    const session = await this.prisma.session.findFirst({
      where: { id: claims.sid, revokedAt: null },
    });
    if (!session || session.userId !== claims.sub) {
      throw new UnauthorizedException('会话已失效');
    }
    return { userId: claims.sub, sessionId: claims.sid };
  }
}
