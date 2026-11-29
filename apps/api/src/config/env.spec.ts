import { loadEnv } from './env';

describe('env schema（启动即校验）', () => {
  const base = { NODE_ENV: 'test', DATABASE_URL: 'postgresql://u:p@localhost:5432/t' };

  it('缺 DATABASE_URL 启动失败', () => {
    expect(() => loadEnv({ NODE_ENV: 'test' } as NodeJS.ProcessEnv)).toThrow(/DATABASE_URL/);
  });

  it('非法 PORT 启动失败', () => {
    expect(() => loadEnv({ ...base, PORT: 'abc' } as NodeJS.ProcessEnv)).toThrow(
      /环境变量校验失败/,
    );
  });

  it('缺省项有默认值', () => {
    const env = loadEnv(base as NodeJS.ProcessEnv);
    expect(env.PORT).toBe(3000);
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.NODE_ENV).toBe('test');
  });
});
