import { BadRequestException, Injectable } from '@nestjs/common';

import { IdentityService } from './identity.service';
import { SmsService } from './sms.service';

/** 登录凭证（一期：短信验证码；后续 wxmini / wxmp 各自扩展） */
export type AuthCredential = {
  readonly kind: 'sms';
  readonly phone: string;
  readonly code: string;
};

/**
 * 身份提供方抽象（DEV_PROGRESS §2.5-1）：AuthProvider.verify(凭证) → userId。
 * userId 永远是内部 user_id；凭证与身份的映射只经由此接口兑现。
 */
export interface AuthProvider {
  verify(credential: AuthCredential): Promise<string>;
}

/** 短信验证码登录提供方（一期） */
@Injectable()
export class SmsAuthProvider implements AuthProvider {
  constructor(
    private readonly sms: SmsService,
    private readonly identities: IdentityService,
  ) {}

  async verify(credential: AuthCredential): Promise<string> {
    if (credential.kind !== 'sms') {
      throw new BadRequestException('不支持的凭证类型');
    }
    await this.sms.verifyCode(credential.phone, credential.code);
    return this.identities.findOrCreateUser('phone', credential.phone);
  }
}
