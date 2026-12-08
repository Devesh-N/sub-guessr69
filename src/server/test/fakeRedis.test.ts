import { describe, expect, it } from 'vitest';
import { createFakeRedis } from './fakeRedis';

describe('createFakeRedis', () => {
  it('stores, reads and deletes values', async () => {
    const redis = createFakeRedis();

    await redis.set('a', '1');
    expect(await redis.get('a')).toBe('1');
    expect(await redis.exists('a', 'b')).toBe(1);

    await redis.del('a');
    expect(await redis.get('a')).toBeUndefined();
  });

  it('honours nx', async () => {
    const redis = createFakeRedis();

    await redis.set('a', '1');
    await redis.set('a', '2', { nx: true });

    expect(await redis.get('a')).toBe('1');
  });

  it('increments missing keys from zero', async () => {
    const redis = createFakeRedis();

    expect(await redis.incrBy('n', 1)).toBe(1);
    expect(await redis.incrBy('n', 2)).toBe(3);
  });

  it('expires keys after expire() seconds', async () => {
    const redis = createFakeRedis();

    await redis.incrBy('n', 1);
    await redis.expire('n', 10);
    redis.advance(9_999);
    expect(await redis.get('n')).toBe('1');

    redis.advance(1);
    expect(await redis.get('n')).toBeUndefined();
    expect(redis.keys()).toEqual([]);
  });

  it('expires keys at the set() expiration date', async () => {
    const redis = createFakeRedis();

    await redis.set('a', '1', { expiration: new Date(5_000) });
    redis.advance(5_000);

    expect(await redis.get('a')).toBeUndefined();
  });

  it('keeps an existing expiry when incrementing', async () => {
    const redis = createFakeRedis();

    await redis.incrBy('n', 1);
    await redis.expire('n', 10);
    await redis.incrBy('n', 1);

    expect(await redis.expireTime('n')).toBe(10);
  });
});
