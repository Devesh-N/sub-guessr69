import { describe, expect, it, vi } from 'vitest';
import { reddit } from '@devvit/web/server';
import { createPost, POST_TITLE } from './post';

vi.mock('@devvit/web/server', () => ({
  reddit: {
    submitCustomPost: vi.fn(async () => ({
      id: 't3_abc123',
      permalink: '/r/testsub/comments/abc123/real_or_fake/',
      title: 'ignored',
    })),
  },
}));

describe('createPost', () => {
  it('submits one game post with the game title', async () => {
    await createPost();

    expect(reddit.submitCustomPost).toHaveBeenCalledTimes(1);
    expect(reddit.submitCustomPost).toHaveBeenCalledWith({ title: POST_TITLE });
  });

  it('returns only the id and permalink', async () => {
    await expect(createPost()).resolves.toStrictEqual({
      id: 't3_abc123',
      permalink: '/r/testsub/comments/abc123/real_or_fake/',
    });
  });

  it('propagates failures', async () => {
    vi.mocked(reddit.submitCustomPost).mockRejectedValueOnce(new Error('nope'));

    await expect(createPost()).rejects.toThrow('nope');
  });
});

describe('POST_TITLE', () => {
  it('is a real title, not the app slug', () => {
    expect(POST_TITLE.length).toBeGreaterThan(10);
    expect(POST_TITLE.length).toBeLessThanOrEqual(300);
    expect(POST_TITLE).not.toBe('sub-guessr69');
  });
});
