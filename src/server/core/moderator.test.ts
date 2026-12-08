import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reddit } from '@devvit/web/server';
import { isModerator } from './moderator';

const ctx: { subredditName: string | undefined } = { subredditName: 'testsub' };

vi.mock('@devvit/web/server', () => ({
  get context() {
    return ctx;
  },
  reddit: { getCurrentUsername: vi.fn(), getModerators: vi.fn() },
}));

const username = vi.mocked(reddit.getCurrentUsername);
const moderators = vi.mocked(reddit.getModerators);

const listing = (names: string[]) => ({
  all: async () => names.map((n) => ({ username: n })),
});

beforeEach(() => {
  ctx.subredditName = 'testsub';
  username.mockReset();
  moderators.mockReset();
  username.mockResolvedValue('mod_user');
  // @ts-expect-error: a partial Listing is enough for these tests
  moderators.mockReturnValue(listing(['mod_user']));
});

describe('isModerator', () => {
  it('is true when the current user moderates this subreddit', async () => {
    expect(await isModerator()).toBe(true);
    expect(moderators).toHaveBeenCalledWith(
      expect.objectContaining({
        subredditName: 'testsub',
        username: 'mod_user',
      })
    );
  });

  it('ignores letter case in the username', async () => {
    username.mockResolvedValue('Mod_User');
    expect(await isModerator()).toBe(true);
  });

  it('is false when the user is not a moderator', async () => {
    username.mockResolvedValue('player_one');
    // @ts-expect-error: a partial Listing is enough for these tests
    moderators.mockReturnValue(listing([]));
    expect(await isModerator()).toBe(false);
  });

  it('is false when the listing holds someone else', async () => {
    username.mockResolvedValue('player_one');
    expect(await isModerator()).toBe(false);
  });

  it('is false when logged out, without asking for moderators', async () => {
    username.mockResolvedValue(undefined);
    expect(await isModerator()).toBe(false);
    expect(moderators).not.toHaveBeenCalled();
  });

  it('is false without a subreddit, without asking for moderators', async () => {
    ctx.subredditName = undefined;
    expect(await isModerator()).toBe(false);
    expect(moderators).not.toHaveBeenCalled();
  });

  it('lets Reddit errors propagate (callers fail closed)', async () => {
    username.mockRejectedValue(new Error('boom'));
    await expect(isModerator()).rejects.toThrow('boom');
  });
});
