import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkRateLimit, RATE_LIMITS } from './ratelimit';

const { fake } = await vi.hoisted(async () => {
  const { createFakeRedis } = await import('../test/fakeRedis');
  return { fake: createFakeRedis() };
});

vi.mock('@devvit/web/server', () => ({ redis: fake }));

const rule = { limit: 3, windowSeconds: 60 };
const windowMs = rule.windowSeconds * 1000;

/** Move the fake clock to the first millisecond of the next window. */
const startFreshWindow = () => {
  fake.advance(windowMs - (fake.now() % windowMs));
};

const hit = (userId = 't2_alice', action = 'guess') =>
  checkRateLimit(action, userId, rule, fake.now());

beforeEach(async () => {
  await fake.del(...fake.keys());
  startFreshWindow();
});

describe('checkRateLimit', () => {
  it('allows requests up to the limit within a window', async () => {
    for (let i = 0; i < rule.limit; i++) {
      await expect(hit()).resolves.toStrictEqual({
        allowed: true,
        retryAfterSeconds: 0,
      });
    }
  });

  it('blocks the request after the limit and says when to retry', async () => {
    for (let i = 0; i < rule.limit; i++) await hit();
    fake.advance(15_500);

    await expect(hit()).resolves.toStrictEqual({
      allowed: false,
      retryAfterSeconds: 45,
    });
  });

  it('allows requests again in the next window', async () => {
    for (let i = 0; i <= rule.limit; i++) await hit();
    startFreshWindow();

    await expect(hit()).resolves.toMatchObject({ allowed: true });
  });

  it('counts each user separately', async () => {
    for (let i = 0; i < rule.limit; i++) await hit('t2_alice');

    await expect(hit('t2_bob')).resolves.toMatchObject({ allowed: true });
    await expect(hit('t2_alice')).resolves.toMatchObject({ allowed: false });
  });

  it('counts each action separately', async () => {
    for (let i = 0; i < rule.limit; i++) await hit('t2_alice', 'guess');

    await expect(hit('t2_alice', 'new-game')).resolves.toMatchObject({
      allowed: true,
    });
  });

  it('stores counters under namespaced keys that expire', async () => {
    await hit('t2_alice', 'guess');

    const keys = fake.keys();
    expect(keys).toHaveLength(1);
    expect(keys[0]).toMatch(/^ratelimit:guess:t2_alice:/);

    fake.advance(windowMs);
    expect(fake.keys()).toEqual([]);
  });

  it('sets the expiry only once per window', async () => {
    const expire = vi.spyOn(fake, 'expire');

    await hit();
    await hit();

    expect(expire).toHaveBeenCalledTimes(1);
    expect(expire).toHaveBeenCalledWith(expect.any(String), rule.windowSeconds);
  });

  it('fails closed when redis errors', async () => {
    vi.spyOn(fake, 'incrBy').mockRejectedValueOnce(new Error('redis down'));

    await expect(hit()).rejects.toThrow();
  });

  it.each([
    ['empty user id', 'guess', '', rule],
    ['empty action', '', 't2_alice', rule],
    ['zero limit', 'guess', 't2_alice', { limit: 0, windowSeconds: 60 }],
    ['zero window', 'guess', 't2_alice', { limit: 1, windowSeconds: 0 }],
    [
      'fractional limit',
      'guess',
      't2_alice',
      { limit: 1.5, windowSeconds: 60 },
    ],
  ])('rejects %s', async (_label, action, userId, badRule) => {
    await expect(
      checkRateLimit(action, userId, badRule, fake.now())
    ).rejects.toBeInstanceOf(RangeError);
  });
});

describe('RATE_LIMITS', () => {
  it('defines sane limits for every action', () => {
    for (const limit of Object.values(RATE_LIMITS)) {
      expect(Number.isInteger(limit.limit)).toBe(true);
      expect(limit.limit).toBeGreaterThan(0);
      expect(Number.isInteger(limit.windowSeconds)).toBe(true);
      expect(limit.windowSeconds).toBeGreaterThan(0);
    }
  });

  it('covers guesses and new games', () => {
    expect(Object.keys(RATE_LIMITS).sort()).toEqual(['guess', 'newGame']);
  });
});
