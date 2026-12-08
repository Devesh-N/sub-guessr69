import { beforeEach, describe, expect, it, vi } from 'vitest';
import { redis } from '@devvit/web/server';
import { claimInstallPost, releaseInstallPost } from './installPost';

const store = new Map<string, string>();

vi.mock('@devvit/web/server', () => ({
  redis: { set: vi.fn(), del: vi.fn() },
}));

const set = vi.mocked(redis.set);
const del = vi.mocked(redis.del);

beforeEach(() => {
  store.clear();
  set.mockReset();
  del.mockReset();
  set.mockImplementation(async (key, value, options) => {
    if (options?.nx && store.has(key)) return '';
    store.set(key, value);
    return 'OK';
  });
  del.mockImplementation(async (...keys) => {
    for (const key of keys) store.delete(key);
  });
});

describe('claimInstallPost', () => {
  it('succeeds the first time only', async () => {
    expect(await claimInstallPost()).toBe(true);
    expect(await claimInstallPost()).toBe(false);
    expect(await claimInstallPost()).toBe(false);
  });

  it('claims atomically with nx', async () => {
    await claimInstallPost();
    expect(set).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      expect.objectContaining({ nx: true })
    );
  });

  it('can be claimed again after a release', async () => {
    await claimInstallPost();
    await releaseInstallPost();
    expect(await claimInstallPost()).toBe(true);
  });
});
