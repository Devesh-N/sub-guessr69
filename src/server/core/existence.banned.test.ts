import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reddit } from '@devvit/web/server';
import { checkSubredditExists } from './existence';

// During the 2026-12-08 playtest, banned subreddits (r/The_Donald,
// r/fatpeoplehate) came back as an info object with no fields at all.

vi.mock('@devvit/web/server', () => ({
  reddit: { getSubredditInfoByName: vi.fn() },
}));

const lookup = vi.mocked(reddit.getSubredditInfoByName);

beforeEach(() => {
  lookup.mockReset();
});

describe('checkSubredditExists with banned subreddits', () => {
  it('counts a banned subreddit as existing and labels it banned', async () => {
    lookup.mockResolvedValue({});

    await expect(checkSubredditExists('The_Donald')).resolves.toStrictEqual({
      exists: true,
      reveal: {
        name: 'The_Donald',
        description: '',
        subscribers: 0,
        banned: true,
      },
    });
  });

  it('does not label a normal subreddit as banned', async () => {
    lookup.mockResolvedValue({ name: 'Bossfight', subscribersCount: 5 });

    const result = await checkSubredditExists('Bossfight');

    expect(result.reveal).not.toHaveProperty('banned');
  });

  it('does not label a subreddit with only a title as banned', async () => {
    lookup.mockResolvedValue({ title: 'Some title' });

    const result = await checkSubredditExists('SomeSub');

    expect(result.reveal).not.toHaveProperty('banned');
  });
});
