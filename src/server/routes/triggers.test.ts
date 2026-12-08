import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { createPost } from '../core/post';

vi.mock('@devvit/web/server', () => ({
  context: { subredditName: 'testsub' },
  reddit: {},
  redis: {},
}));

// Amended with owner approval: the install trigger now posts only once.
vi.mock('../core/installPost', () => ({
  claimInstallPost: vi.fn(async () => true),
  releaseInstallPost: vi.fn(async () => {}),
}));

vi.mock('../core/post', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../core/post')>()),
  createPost: vi.fn(),
}));

const create = vi.mocked(createPost);
const app = createApp();
const install = () =>
  app.request('/internal/triggers/on-app-install', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'AppInstall' }),
  });

beforeEach(() => {
  create.mockReset();
  create.mockResolvedValue({
    id: 't3_abc123',
    permalink: '/r/testsub/comments/abc123/real_or_fake/',
  });
});

describe('POST /internal/triggers/on-app-install', () => {
  it('creates one game post', async () => {
    const res = await install();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: 'success' });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('reports failure without error details', async () => {
    create.mockRejectedValue(new Error('internal secret detail'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await install();

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'error' });
    expect(JSON.stringify(body)).not.toContain('secret');
  });
});
