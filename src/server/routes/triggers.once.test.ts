import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { claimInstallPost, releaseInstallPost } from '../core/installPost';
import { createPost } from '../core/post';

vi.mock('@devvit/web/server', () => ({
  context: { subredditName: 'testsub' },
  reddit: {},
  redis: {},
}));

vi.mock('../core/installPost', () => ({
  claimInstallPost: vi.fn(),
  releaseInstallPost: vi.fn(),
}));

vi.mock('../core/post', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../core/post')>()),
  createPost: vi.fn(),
}));

const claim = vi.mocked(claimInstallPost);
const release = vi.mocked(releaseInstallPost);
const create = vi.mocked(createPost);
const app = createApp();
const install = () =>
  app.request('/internal/triggers/on-app-install', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'AppInstall' }),
  });

beforeEach(() => {
  claim.mockReset();
  release.mockReset();
  create.mockReset();
  release.mockResolvedValue(undefined);
  create.mockResolvedValue({
    id: 't3_abc123',
    permalink: '/r/testsub/comments/abc123/real_or_fake/',
  });
});

describe('POST /internal/triggers/on-app-install runs once', () => {
  it('creates no post when one was already created', async () => {
    claim.mockResolvedValue(false);

    const res = await install();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: 'success' });
    expect(create).not.toHaveBeenCalled();
  });

  it('claims before creating the post', async () => {
    claim.mockResolvedValue(true);

    await install();

    expect(claim).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);
    expect(release).not.toHaveBeenCalled();
  });

  it('releases the claim when creating the post fails', async () => {
    claim.mockResolvedValue(true);
    create.mockRejectedValue(new Error('boom'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await install();

    expect(res.status).toBe(400);
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('creates no post when the claim fails', async () => {
    claim.mockRejectedValue(new Error('redis down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await install();

    expect(res.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
});
