import { clientContextMiddleware, RequestWithClient } from './client-context.middleware';

function run(headers: Record<string, unknown>): string | undefined {
  const req = { headers, client: undefined } as unknown as RequestWithClient;
  let called = false;
  clientContextMiddleware(req, {}, () => {
    called = true;
  });
  if (!called) throw new Error('next() 未调用');
  return req.client;
}

describe('x-client 中间件（§2.5-4）', () => {
  it('缺少 x-client 落默认端 android', () => {
    expect(run({})).toBe('android');
  });

  it('合法值原样透传', () => {
    expect(run({ 'x-client': 'wxmini' })).toBe('wxmini');
    expect(run({ 'x-client': 'web' })).toBe('web');
  });

  it('非法值落默认端 android', () => {
    expect(run({ 'x-client': 'desktop' })).toBe('android');
  });

  it('数组头取首个值', () => {
    expect(run({ 'x-client': ['wxmini', 'web'] })).toBe('wxmini');
  });
});
