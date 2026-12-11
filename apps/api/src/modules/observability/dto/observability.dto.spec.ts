import { parseErrorQuery } from './observability.dto';

describe('错误上报查询校验（T5.6）', () => {
  it('缺省 limit 为 50', () => {
    expect(parseErrorQuery({})).toEqual({ limit: 50 });
  });

  it('converts string limit and keeps filters', () => {
    expect(parseErrorQuery({ limit: '10', requestId: 'r-1', code: 'INTERNAL_ERROR' })).toEqual({
      limit: 10,
      requestId: 'r-1',
      code: 'INTERNAL_ERROR',
    });
  });

  it('非法 limit 抛 400', () => {
    expect(() => parseErrorQuery({ limit: '0' })).toThrow();
    expect(() => parseErrorQuery({ limit: 'abc' })).toThrow();
    expect(() => parseErrorQuery({ limit: '201' })).toThrow();
  });

  it('超长 requestId 抛 400', () => {
    expect(() => parseErrorQuery({ requestId: 'x'.repeat(65) })).toThrow();
  });
});
