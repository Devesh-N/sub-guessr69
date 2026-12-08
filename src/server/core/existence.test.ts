import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reddit } from '@devvit/web/server';
import {
  checkSubredditExists,
  InvalidSubredditNameError,
  MAX_DESCRIPTION_LENGTH,
  RedditUnavailableError,
} from './existence';

vi.mock('@devvit/web/server', () => ({
  reddit: { getSubredditInfoByName: vi.fn() },
}));

const lookup = vi.mocked(reddit.getSubredditInfoByName);

beforeEach(() => {
  lookup.mockReset();
});

describe('checkSubredditExists', () => {
  it('reports an existing subreddit with its details', async () => {
    lookup.mockResolvedValue({
      name: 'Bossfight',
      title: 'Bossfight',
      description: { markdown: 'Pictures of bosses.' },
      subscribersCount: 1234,
    });

    await expect(checkSubredditExists('bossfight')).resolves.toStrictEqual({
      exists: true,
      reveal: {
        name: 'Bossfight',
        description: 'Pictures of bosses.',
        subscribers: 1234,
      },
    });
    expect(lookup).toHaveBeenCalledTimes(1);
    expect(lookup).toHaveBeenCalledWith('bossfight');
  });

  it('falls back to the requested name, the title and zero subscribers', async () => {
    lookup.mockResolvedValue({ title: 'A title' });

    await expect(checkSubredditExists('SomeSub')).resolves.toStrictEqual({
      exists: true,
      reveal: { name: 'SomeSub', description: 'A title', subscribers: 0 },
    });
  });

  it('uses an empty description when there is none', async () => {
    lookup.mockResolvedValue({ name: 'SomeSub' });

    const result = await checkSubredditExists('SomeSub');

    expect(result.reveal?.description).toBe('');
  });

  it('trims and truncates long descriptions', async () => {
    lookup.mockResolvedValue({
      name: 'SomeSub',
      description: { markdown: `  ${'a'.repeat(1000)}  ` },
    });

    const result = await checkSubredditExists('SomeSub');
    const description = result.reveal?.description ?? '';

    expect(description.length).toBe(MAX_DESCRIPTION_LENGTH);
    expect(description.endsWith('…')).toBe(true);
    expect(description.startsWith('a')).toBe(true);
  });

  it.each([
    ['NSFW', { isNsfw: true }],
    ['quarantined', { isQuarantined: true }],
  ])('hides the details of a %s subreddit', async (_label, flags) => {
    lookup.mockResolvedValue({
      name: 'SomeSub',
      description: { markdown: 'not for the game' },
      subscribersCount: 5,
      ...flags,
    });

    await expect(checkSubredditExists('SomeSub')).resolves.toStrictEqual({
      exists: true,
      reveal: null,
    });
  });

  it('reports a missing subreddit as not existing', async () => {
    lookup.mockRejectedValue(new Error('subreddit info not found'));

    await expect(
      checkSubredditExists('PigeonsWithReceipts')
    ).resolves.toStrictEqual({ exists: false, reveal: null });
  });

  it('treats any other error as Reddit being unavailable', async () => {
    lookup.mockRejectedValue(new Error('upstream timeout: secret-host:443'));

    const error = await checkSubredditExists('SomeSub').catch(
      (e: unknown) => e
    );

    expect(error).toBeInstanceOf(RedditUnavailableError);
    expect(String(error)).not.toContain('secret-host');
  });

  it('treats a non-Error rejection as Reddit being unavailable', async () => {
    lookup.mockRejectedValue('boom');

    await expect(checkSubredditExists('SomeSub')).rejects.toBeInstanceOf(
      RedditUnavailableError
    );
  });

  it.each([
    '',
    'ab',
    'has space',
    '../etc',
    '_leading',
    'a'.repeat(22),
    'r/Bossfight',
  ])('rejects invalid name %j without calling Reddit', async (name) => {
    await expect(checkSubredditExists(name)).rejects.toBeInstanceOf(
      InvalidSubredditNameError
    );
    expect(lookup).not.toHaveBeenCalled();
  });
});
