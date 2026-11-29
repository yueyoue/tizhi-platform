import { describe, expect, it } from 'vitest';

import { API_PREFIX, ErrorCodes } from './index';

describe('shared constants', () => {
  it('API 前缀固定为 /v1（小程序预留 §2.5-5）', () => {
    expect(API_PREFIX).toBe('/v1');
  });

  it('错误码枚举完整', () => {
    expect(ErrorCodes.VALIDATION_ERROR).toBe('VALIDATION_ERROR');
    expect(ErrorCodes.INTERNAL_ERROR).toBe('INTERNAL_ERROR');
    expect(Object.keys(ErrorCodes)).toHaveLength(7);
  });
});
