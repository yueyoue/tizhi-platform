import { randomInt } from 'node:crypto';

/**
 * 短信通道抽象（DEV_PROGRESS §8-3：Provider + Mock）。
 * 验证码由业务层生成并落库，通道只负责送达；真实服务商到位后只替换实现。
 */
export interface SmsProvider {
  sendCode(phone: string, code: string): Promise<void>;
}

/** Nest 注入令牌（绑定具体通道实现） */
export const SMS_PROVIDER = 'SMS_PROVIDER';

/** Mock 通道：不发真实短信，把内容记在内存供测试回读（CI 一律用 Mock，§3.3） */
export class MockSmsProvider implements SmsProvider {
  readonly sent: Array<{ phone: string; code: string; at: Date }> = [];

  async sendCode(phone: string, code: string): Promise<void> {
    this.sent.push({ phone, code, at: new Date() });
  }

  /** 测试辅助：取某手机号最近一条验证码 */
  lastCode(phone: string): string | undefined {
    for (let i = this.sent.length - 1; i >= 0; i--) {
      if (this.sent[i].phone === phone) {
        return this.sent[i].code;
      }
    }
    return undefined;
  }
}

/** 大陆手机号格式 */
export function isPhone(phone: string): boolean {
  return /^1[3-9]\d{9}$/.test(phone);
}

/** 生成 6 位数字验证码（crypto 随机） */
export function generateSmsCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}
