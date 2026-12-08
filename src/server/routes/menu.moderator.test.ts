import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { isModerator } from '../core/moderator';
import { createPost } from '../core/post';

vi.mock('@devvit/web/server', () => ({
  context: { subredditName: 'testsub' },
  reddit: {},
  redis: {},
}));

vi.mock('../core/moderator', () => ({ isModerator: vi.fn() }));

vi.mock('../core/post', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../core/post')>()),
  createPost: vi.fn(),
}));

const mod = vi.mocked(isModerator);
const create = vi.mocked(createPost);
const app = createApp();
const postCreate = () =>
  app.request('/internal/menu/post-create', { method: 'POST' });

beforeEach(() => {
  mod.mockReset();
  create.mockReset();
  create.mockResolvedValue({
    id: 't3_abc123',
    permalink: '/r/testsub/comments/abc123/real_or_fake/',
  });
});

describe('POST /internal/menu/post-create moderator check', () => {
  it('refuses non-moderators without creating a post', async () => {
    mod.mockResolvedValue(false);

    const res = await postCreate();

    expect(res.status).toBe(403);
    expect(await res.json()).toStrictEqual({
      showToast: 'Only moderators can create posts',
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('fails closed when the check itself fails', async () => {
    mod.mockRejectedValue(new Error('internal secret detail'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await postCreate();

    expect(res.ok).toBe(false);
    expect(JSON.stringify(await res.json())).not.toContain('secret');
    expect(create).not.toHaveBeenCalled();
  });

  it('creates the post for moderators', async () => {
    mod.mockResolvedValue(true);

    const res = await postCreate();

    expect(res.status).toBe(200);
    expect(create).toHaveBeenCalledTimes(1);
  });
});
