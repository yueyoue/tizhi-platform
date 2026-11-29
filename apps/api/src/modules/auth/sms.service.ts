import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { PrismaService } from '../../common/prisma.service';
import { generateSmsCode, isPhone, SmsProvider, SMS_PROVIDER } from './sms/sms-provider';

/** 同号发送冷却（秒）——验收：同号 1 分钟内二次请求被拒 */
export const SMS_COOLDOWN_SECONDS = 60;
/** 单号单日发送上限 */
export const SMS_DAILY_LIMIT = 10;
/** 验证码有效期（秒） */
export const SMS_CODE_TTL_SECONDS = 300;

/**
 * 短信验证码服务：发码（格式 → 60s 频控 → 单日上限 → 落库 → 通道送达）+ 验码（一次性）。
 * 频控与上限依据 sms_send_records 落库判定，重启不丢。
 */
@Injectable()
export class SmsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(SMS_PROVIDER) private readonly provider: SmsProvider,
  ) {}

  async sendCode(phone: string): Promise<void> {
    if (!isPhone(phone)) {
      throw new BadRequestException('手机号格式不正确');
    }
    const now = new Date();

    // 60s 频控：同号冷却期内拒绝
    const recent = await this.prisma.smsSendRecord.findFirst({
      where: { phone, sentAt: { gt: new Date(now.getTime() - SMS_COOLDOWN_SECONDS * 1000) } },
      orderBy: { sentAt: 'desc' },
    });
    if (recent) {
      throw new HttpException('发送过于频繁，请稍后再试', HttpStatus.TOO_MANY_REQUESTS);
    }

    // 单日上限
    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);
    const todayCount = await this.prisma.smsSendRecord.count({
      where: { phone, sentAt: { gte: dayStart } },
    });
    if (todayCount >= SMS_DAILY_LIMIT) {
      throw new HttpException('今日发送次数已达上限', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = generateSmsCode();
    await this.prisma.$transaction([
      this.prisma.smsCode.create({
        data: { phone, code, expiresAt: new Date(now.getTime() + SMS_CODE_TTL_SECONDS * 1000) },
      }),
      this.prisma.smsSendRecord.create({ data: { phone } }),
    ]);
    await this.provider.sendCode(phone, code);
  }

  /** 验码：最新一条未消费且未过期的匹配验证码 → 消费（一次性）；否则 401 */
  async verifyCode(phone: string, code: string): Promise<void> {
    const now = new Date();
    const record = await this.prisma.smsCode.findFirst({
      where: { phone, code, consumedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) {
      throw new UnauthorizedException('验证码错误或已过期');
    }
    await this.prisma.smsCode.update({ where: { id: record.id }, data: { consumedAt: now } });
  }
}
