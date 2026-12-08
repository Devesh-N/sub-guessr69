import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@devvit/web/client', () => ({
  context: { username: 'tester' },
  navigateTo: vi.fn(),
  requestExpandedMode: vi.fn(),
}));

describe('entrypoints without #root', () => {
  beforeEach(() => {
    vi.resetModules();
    document.body.innerHTML = '';
  });

  it('game.tsx fails with a clear error', async () => {
    await expect(import('./game')).rejects.toThrow('Missing #root element');
  });

  it('splash.tsx fails with a clear error', async () => {
    await expect(import('./splash')).rejects.toThrow('Missing #root element');
  });
});
