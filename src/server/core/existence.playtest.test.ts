import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reddit } from '@devvit/web/server';
import { checkSubredditExists } from './existence';

// Behaviour observed on real Reddit during the 2026-12-08 playtest.

vi.mock('@devvit/web/server', () => ({
  reddit: { getSubredditInfoByName: vi.fn() },
}));

const lookup = vi.mocked(reddit.getSubredditInfoByName);

beforeEach(() => {
  lookup.mockReset();
});

describe('checkSubredditExists with real sidebar markdown', () => {
  it('reveals the description as plain text', async () => {
    lookup.mockResolvedValue({
      name: 'Bossfight',
      title: 'Bossfight',
      description: {
        markdown:
          '###### [](#h6)\n>Pictures of things that could be **boss fights**.',
      },
      subscribersCount: 1528871,
    });

    const result = await checkSubredditExists('Bossfight');

    expect(result.reveal?.description).toBe(
      'Pictures of things that could be boss fights.'
    );
  });

  it('falls back to the title when the description is only markup', async () => {
    lookup.mockResolvedValue({
      name: 'SomeSub',
      title: 'Some **Sub** title',
      description: { markdown: '###### [](#h6)' },
    });

    const result = await checkSubredditExists('SomeSub');

    expect(result.reveal?.description).toBe('Some Sub title');
  });
});
