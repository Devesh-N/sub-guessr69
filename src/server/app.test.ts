import { describe, expect, it, vi } from 'vitest';

vi.mock('@devvit/web/server', () => ({
  context: {},
  reddit: {},
  redis: {},
  createServer: vi.fn(),
  getServerPort: vi.fn(),
}));

const serve = vi.fn();
vi.mock('@hono/node-server', () => ({ serve }));

describe('createApp', () => {
  it('builds the app without starting a server', async () => {
    const { createApp } = await import('./app');

    createApp();

    expect(serve).not.toHaveBeenCalled();
  });

  it('returns a fresh app on each call', async () => {
    const { createApp } = await import('./app');

    expect(createApp()).not.toBe(createApp());
  });

  it('responds 404 to unknown routes', async () => {
    const { createApp } = await import('./app');

    const res = await createApp().request('/api/does-not-exist');

    expect(res.status).toBe(404);
  });
});
