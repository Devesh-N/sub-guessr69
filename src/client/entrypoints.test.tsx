import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@devvit/web/client', () => ({
  context: { username: 'tester' },
  navigateTo: vi.fn(),
  requestExpandedMode: vi.fn(),
}));

const getRoot = () => {
  const root = document.getElementById('root');
  if (root === null) throw new Error('missing #root');
  return root;
};

describe('entrypoints', () => {
  beforeEach(() => {
    vi.resetModules();
    document.body.innerHTML = '<div id="root"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('game.tsx mounts the game into #root', async () => {
    await act(async () => {
      await import('./game');
    });
    expect(getRoot()).not.toBeEmptyDOMElement();
  });

  it('splash.tsx mounts the splash into #root', async () => {
    await act(async () => {
      await import('./splash');
    });
    expect(getRoot()).not.toBeEmptyDOMElement();
  });
});
