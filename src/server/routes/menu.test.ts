import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { createPost } from '../core/post';

vi.mock('@devvit/web/server', () => ({
  context: { subredditName: 'testsub' },
  reddit: {},
  redis: {},
}));

// Amended with owner approval: the menu now checks for a moderator.
vi.mock('../core/moderator', () => ({
  isModerator: vi.fn(async () => true),
}));

vi.mock('../core/post', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../core/post')>()),
  createPost: vi.fn(),
}));

const create = vi.mocked(createPost);
const app = createApp();
const postCreate = () =>
  app.request('/internal/menu/post-create', { method: 'POST' });

beforeEach(() => {
  create.mockReset();
  create.mockResolvedValue({
    id: 't3_abc123',
    permalink: '/r/testsub/comments/abc123/real_or_fake/',
  });
});

describe('POST /internal/menu/post-create', () => {
  it('creates a post and navigates to its permalink', async () => {
    const res = await postCreate();

    expect(res.status).toBe(200);
    expect(await res.json()).toStrictEqual({
      navigateTo:
        'https://www.reddit.com/r/testsub/comments/abc123/real_or_fake/',
    });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('shows a toast without error details when creation fails', async () => {
    create.mockRejectedValue(new Error('internal secret detail'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await postCreate();

    expect(res.status).toBe(400);
    expect(await res.json()).toStrictEqual({
      showToast: 'Failed to create post',
    });
    expect(log).toHaveBeenCalled();
  });
});

describe('devvit.json post-create menu item', () => {
  type MenuItem = {
    label: string;
    forUserType?: string;
    endpoint: string;
  };
  const config: { menu: { items: MenuItem[] } } = JSON.parse(
    readFileSync(new URL('../../../devvit.json', import.meta.url), 'utf8')
  );
  const item = config.menu.items.find(
    (i) => i.endpoint === '/internal/menu/post-create'
  );

  it('is only offered to moderators', () => {
    expect(item?.forUserType).toBe('moderator');
  });

  it('has a descriptive label', () => {
    expect(item?.label).toBe('Create a Sub Guessr post');
  });
});
