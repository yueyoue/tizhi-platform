import { describe, expect, it } from 'vitest';

import { API_PREFIX, ClientTypes, DEFAULT_CLIENT_TYPE, ErrorCodes, isClientType } from './index';

describe('shared constants', () => {
  it('API 前缀固定为 /v1（小程序预留 §2.5-5）', () => {
    expect(API_PREFIX).toBe('/v1');
  });

  it('错误码枚举完整', () => {
    expect(ErrorCodes.VALIDATION_ERROR).toBe('VALIDATION_ERROR');
    expect(ErrorCodes.INTERNAL_ERROR).toBe('INTERNAL_ERROR');
    expect(Object.keys(ErrorCodes)).toHaveLength(7);
  });

  it('x-client 类型校验：合法值通过，非法值/非字符串拒绝', () => {
    expect(ClientTypes).toEqual(['android', 'wxmini', 'web']);
    expect(DEFAULT_CLIENT_TYPE).toBe('android');
    expect(isClientType('wxmini')).toBe(true);
    expect(isClientType('desktop')).toBe(false);
    expect(isClientType(undefined)).toBe(false);
    expect(isClientType(['android'])).toBe(false);
  });
});
