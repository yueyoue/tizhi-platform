import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { RequestWithUser } from './access-token.guard';

/** 取当前登录用户（需配合 AccessTokenGuard） */
export const AuthUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): { userId: string; sessionId: string } => {
    return context.switchToHttp().getRequest<RequestWithUser>().user;
  },
);
