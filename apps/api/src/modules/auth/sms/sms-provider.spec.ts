import { generateSmsCode, isPhone, MockSmsProvider } from './sms-provider';

describe('短信通道 Mock 与验证码工具（T1.1）', () => {
  it('isPhone：大陆手机号格式校验', () => {
    expect(isPhone('13912345678')).toBe(true);
    expect(isPhone('12912345678')).toBe(false);
    expect(isPhone('1391234567')).toBe(false);
    expect(isPhone('139123456789')).toBe(false);
    expect(isPhone('')).toBe(false);
  });

  it('generateSmsCode：生成 6 位数字验证码', () => {
    for (let i = 0; i < 20; i++) {
      expect(generateSmsCode()).toMatch(/^\d{6}$/);
    }
  });

  it('MockSmsProvider：记录并可回读最近验证码', async () => {
    const mock = new MockSmsProvider();
    await mock.sendCode('13912345678', '123456');
    await mock.sendCode('13912345678', '654321');
    await mock.sendCode('13800000000', '111222');
    expect(mock.sent).toHaveLength(3);
    expect(mock.lastCode('13912345678')).toBe('654321');
    expect(mock.lastCode('13800000000')).toBe('111222');
    expect(mock.lastCode('13000000000')).toBeUndefined();
  });
});
