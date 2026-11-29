import { hashToken, signToken, verifyToken } from './token.service';

const SECRET = 'test-secret-at-least-16-chars';

describe('access token 签名与校验（T1.2）', () => {
  it('签发→校验 roundtrip 返回 claims', () => {
    const token = signToken({ sub: 'user_1', sid: 'session_1' }, SECRET, 60);
    const claims = verifyToken(token, SECRET);
    expect(claims).not.toBeNull();
    expect(claims?.sub).toBe('user_1');
    expect(claims?.sid).toBe('session_1');
  });

  it('篡改 payload 或签名 → 校验失败', () => {
    const token = signToken({ sub: 'user_1', sid: 'session_1' }, SECRET, 60);
    const [h, p, s] = token.split('.');
    // 篡改 payload（换成别人的 sub）
    const forged = `${h}.${Buffer.from(JSON.stringify({ sub: 'user_2', sid: 'x', exp: 9999999999 })).toString('base64url')}.${s}`;
    expect(verifyToken(forged, SECRET)).toBeNull();
    // 篡改签名
    expect(verifyToken(`${h}.${p}.${s.slice(0, -2)}xx`, SECRET)).toBeNull();
  });

  it('换密钥 → 校验失败', () => {
    const token = signToken({ sub: 'user_1', sid: 'session_1' }, SECRET, 60);
    expect(verifyToken(token, 'another-secret-16-chars')).toBeNull();
  });

  it('过期 token → 校验失败', () => {
    const token = signToken({ sub: 'user_1', sid: 'session_1' }, SECRET, -10);
    expect(verifyToken(token, SECRET)).toBeNull();
  });

  it('畸形 token → 校验失败', () => {
    expect(verifyToken('', SECRET)).toBeNull();
    expect(verifyToken('a.b', SECRET)).toBeNull();
    expect(verifyToken('a.b.c.d', SECRET)).toBeNull();
  });

  it('hashToken 稳定且区分不同输入', () => {
    expect(hashToken('abc')).toBe(hashToken('abc'));
    expect(hashToken('abc')).not.toBe(hashToken('abd'));
  });
});
