import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app';

vi.mock('@devvit/web/server', () => ({
  context: { postId: 't3_post', subredditName: 'testsub' },
  reddit: { submitCustomPost: vi.fn(async () => ({ id: 't3_new' })) },
  redis: {},
}));

type DevvitConfig = {
  menu?: { items?: { endpoint: string }[] };
  forms?: Record<string, string>;
  triggers?: Record<string, string>;
};

const config: DevvitConfig = JSON.parse(
  readFileSync(new URL('../../devvit.json', import.meta.url), 'utf8')
);

const endpoints = [
  ...(config.menu?.items ?? []).map((item) => item.endpoint),
  ...Object.values(config.forms ?? {}),
  ...Object.values(config.triggers ?? {}),
];

describe('devvit.json', () => {
  it('declares at least one endpoint', () => {
    expect(endpoints.length).toBeGreaterThan(0);
  });

  it('only declares /internal endpoints', () => {
    for (const endpoint of endpoints) {
      expect(endpoint.startsWith('/internal/')).toBe(true);
    }
  });

  it('does not declare the example form', () => {
    expect(config.forms ?? {}).not.toHaveProperty('exampleForm');
  });

  it.each(endpoints)('routes %s', async (endpoint) => {
    const res = await createApp().request(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'AppInstall' }),
    });

    expect(res.status).not.toBe(404);
  });
});
