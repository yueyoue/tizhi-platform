import { JsonLogger } from './json-logger';

describe('JsonLogger', () => {
  const logger = new JsonLogger();

  it('writes at each level without throwing', () => {
    expect(() => logger.log('msg', 'ctx')).not.toThrow();
    expect(() => logger.error('msg', 'trace', 'ctx')).not.toThrow();
    expect(() => logger.warn('msg', 'ctx')).not.toThrow();
    expect(() => logger.debug('msg', 'ctx')).not.toThrow();
    expect(() => logger.verbose('msg', 'ctx')).not.toThrow();
    expect(() => logger.event('test_event', { a: 1 })).not.toThrow();
  });
});
