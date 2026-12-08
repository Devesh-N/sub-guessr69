import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiResult } from './api';
import type { GameView } from '../shared/api';

const api = vi.hoisted(() => ({
  getState: vi.fn(),
  submitGuess: vi.fn(),
  newGame: vi.fn(),
}));
vi.mock('./api', () => api);

import { App } from './App';

const playing: GameView = {
  status: 'playing',
  round: 1,
  totalRounds: 10,
  score: 0,
  question: { id: 'q1', name: 'AskReddit', description: 'Ask.' },
};

const unauthorized: ApiResult<GameView> = {
  ok: false,
  status: 401,
  error: { status: 'error', code: 'unauthorized', message: 'x' },
};

beforeEach(() => {
  api.getState.mockReset();
});

describe('App polish', () => {
  it('keeps the game title on the failure screen', async () => {
    api.getState.mockResolvedValueOnce(unauthorized);

    render(<App />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Real or Fake?' })
    ).toBeInTheDocument();
  });

  it('hides every decoration from assistive technology', async () => {
    api.getState.mockResolvedValueOnce({ ok: true, data: playing });

    const { container } = render(<App />);
    await screen.findByRole('heading', { name: 'r/AskReddit' });

    for (const svg of container.querySelectorAll('svg')) {
      expect(svg.closest('[aria-hidden="true"]')).not.toBeNull();
    }
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });
});
