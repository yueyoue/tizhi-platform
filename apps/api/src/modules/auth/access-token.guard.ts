import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

import { TokenService } from './token.service';

/** 携带登录用户的请求（结构化类型，不依赖 express 类型） */
export interface RequestWithUser {
  headers: Record<string, unknown>;
  user: { userId: string; sessionId: string };
}

/** Bearer access token 守卫：校验签名/过期 + 会话未撤销（撤销即失效，T1.2） */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const header = req.headers['authorization'];
    if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('缺少 access token');
    }
    req.user = await this.tokens.validateAccessToken(header.slice('Bearer '.length));
    return true;
  }
}
