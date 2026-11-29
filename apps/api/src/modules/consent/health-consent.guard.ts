import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { RequestWithUser } from '../auth/access-token.guard';
import { ConsentService } from './consent.service';

/**
 * 健康数据单独同意守卫（T1.3 验收：未单独同意时评测接口返回 403）。
 *
 * 用法：`@UseGuards(AccessTokenGuard, HealthConsentGuard)`，顺序不可颠倒（先认证再判同意）。
 * 每次请求都按当前生效协议版本重新判定，因此撤回同意后立即生效；
 * 评测类路由在 T2.4 接入，接入时只加守卫、不改本类语义。
 */
@Injectable()
export class HealthConsentGuard implements CanActivate {
  constructor(private readonly consents: ConsentService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('缺少登录态');
    }
    if (!(await this.consents.hasHealthConsent(userId))) {
      throw new ForbiddenException('未取得健康数据单独同意，请先完成健康数据授权');
    }
    return true;
  }
}
