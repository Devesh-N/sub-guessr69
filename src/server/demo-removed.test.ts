import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app';

vi.mock('@devvit/web/server', () => ({
  context: { postId: 't3_post', subredditName: 'testsub' },
  reddit: {},
  redis: {},
}));

describe('counter demo removal', () => {
  it.each([
    ['GET', '/api/init'],
    ['POST', '/api/increment'],
    ['POST', '/api/decrement'],
    ['POST', '/internal/menu/example-form'],
    ['POST', '/internal/form/example-submit'],
  ])('%s %s is no longer routed', async (method, path) => {
    const res = await createApp().request(path, { method });

    expect(res.status).toBe(404);
  });
});
