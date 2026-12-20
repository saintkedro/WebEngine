import { describe, expect, it } from 'vitest';
import { createLogger, requestIdFrom } from '../src/index.ts';

function capture() {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger({
    service: 'test',
    write: (line) => lines.push(JSON.parse(line) as Record<string, unknown>),
    now: () => new Date('2026-01-01T00:00:00Z'),
  });
  return { logger, lines };
}

describe('logger', () => {
  it('writes one JSON object per event with correlation fields', () => {
    const { logger, lines } = capture();
    logger.child({ request_id: 'req-12345678', business_id: 'b1', actor_id: 'u1' }).info('saved', { page: 3 });
    expect(lines).toEqual([
      {
        time: '2026-01-01T00:00:00.000Z',
        level: 'info',
        service: 'test',
        message: 'saved',
        request_id: 'req-12345678',
        business_id: 'b1',
        actor_id: 'u1',
        page: 3,
      },
    ]);
  });

  it('respects the minimum level', () => {
    const { logger, lines } = capture();
    logger.debug('hidden');
    expect(lines).toEqual([]);
  });

  it('redacts secrets wherever they appear', () => {
    const { logger, lines } = capture();
    logger.warn('auth', {
      password: 'hunter2',
      headers: { Authorization: 'Bearer x', cookie: 'sb=1' },
      nested: [{ refresh_token: 'r' }],
      serviceRoleKey: 'k',
    });
    const text = JSON.stringify(lines[0]);
    for (const secret of ['hunter2', 'Bearer x', 'sb=1', '"r"', '"k"']) {
      expect(text).not.toContain(secret);
    }
  });

  it('accepts only well-formed upstream request ids', () => {
    expect(requestIdFrom('abc-12345678')).toBe('abc-12345678');
    expect(requestIdFrom('bad id\n')).toMatch(/^[0-9a-f-]{36}$/);
    expect(requestIdFrom(null)).toMatch(/^[0-9a-f-]{36}$/);
  });
});
