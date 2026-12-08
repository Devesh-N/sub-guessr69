import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiErrorCode, GameView, GuessResult } from '../shared/api';
import type { ApiResult } from './api';

const api = vi.hoisted(() => ({
  getState: vi.fn(),
  submitGuess: vi.fn(),
  newGame: vi.fn(),
}));
vi.mock('./api', () => api);

import { App } from './App';

const round = (n: number, score: number, name: string): GameView => ({
  status: 'playing',
  round: n,
  totalRounds: 10,
  score,
  question: { id: `q${n}`, name, description: `About ${name}.` },
});

const finished = (score: number): GameView => ({
  status: 'finished',
  round: 10,
  totalRounds: 10,
  score,
  question: null,
});

const ok = <T,>(data: T): ApiResult<T> => ({ ok: true, data });
const fail = <T,>(status: number, code: ApiErrorCode): ApiResult<T> => ({
  ok: false,
  status,
  error: { status: 'error', code, message: 'server text' },
});

const correct = (game: GameView): GuessResult => ({
  correct: true,
  exists: true,
  reveal: { name: 'AskReddit', description: 'Real one.', subscribers: 2500 },
  game,
});

beforeEach(() => {
  api.getState.mockReset();
  api.submitGuess.mockReset();
  api.newGame.mockReset();
});

describe('App game flow', () => {
  it('shows loading, then the question with its header', async () => {
    api.getState.mockResolvedValueOnce(ok(round(3, 2, 'AskReddit')));

    render(<App />);

    expect(screen.getByText(/loading/i)).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'r/AskReddit' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Q. 3' })).toBeInTheDocument();
    expect(screen.getByText('Score 2')).toBeInTheDocument();
    expect(screen.getByText('About AskReddit.')).toBeInTheDocument();
  });

  it('never shows the answer before a guess', async () => {
    api.getState.mockResolvedValueOnce(ok(round(1, 0, 'AskReddit')));

    render(<App />);
    await screen.findByRole('heading', { name: 'r/AskReddit' });

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/correct|nope|members|exist/i)).toBeNull();
  });

  it('plays a round: guess, reveal, next question', async () => {
    const user = userEvent.setup();
    api.getState.mockResolvedValueOnce(ok(round(1, 0, 'AskReddit')));
    let answer: (value: ApiResult<GuessResult>) => void = () => {};
    api.submitGuess.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Real' }));

    expect(api.submitGuess).toHaveBeenCalledWith({
      questionId: 'q1',
      exists: true,
    });
    expect(screen.getByRole('button', { name: 'Real' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Fake' })).toBeDisabled();

    answer(ok(correct(round(2, 1, 'NotARealSub'))));

    expect(await screen.findByRole('status')).toHaveTextContent('Correct!');
    expect(screen.getByText('2.5K members')).toBeInTheDocument();
    expect(screen.getByText('Score 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Real' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(
      screen.getByRole('heading', { name: 'r/NotARealSub' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Q. 2' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('ends the game and starts another', async () => {
    const user = userEvent.setup();
    api.getState.mockResolvedValueOnce(ok(round(10, 6, 'AskReddit')));
    api.submitGuess.mockResolvedValueOnce(ok(correct(finished(7))));
    api.newGame.mockResolvedValueOnce(ok(round(1, 0, 'Fresh')));
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Fake' }));
    await user.click(
      await screen.findByRole('button', { name: 'See results' })
    );

    expect(screen.getByText('7/10')).toBeInTheDocument();
    expect(screen.getByText('Seasoned redditor')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Play again' }));

    expect(
      await screen.findByRole('heading', { name: 'r/Fresh' })
    ).toBeInTheDocument();
    expect(api.newGame).toHaveBeenCalledTimes(1);
  });

  it('shows the end screen straight away for a finished game', async () => {
    api.getState.mockResolvedValueOnce(ok(finished(3)));

    render(<App />);

    expect(await screen.findByText('3/10')).toBeInTheDocument();
    expect(screen.getByText('Touch grass')).toBeInTheDocument();
  });

  it('recovers from a failed load with Try again', async () => {
    const user = userEvent.setup();
    api.getState
      .mockResolvedValueOnce(fail(503, 'unavailable'))
      .mockResolvedValueOnce(ok(round(1, 0, 'AskReddit')));
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Can't reach Reddit right now"
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('heading', { name: 'r/AskReddit' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('asks a logged-out player to log in', async () => {
    api.getState.mockResolvedValueOnce(fail(401, 'unauthorized'));

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Log in to play'
    );
    expect(screen.queryByRole('button', { name: 'Real' })).toBeNull();
  });

  it('keeps the question when a guess fails, and Try again resends it', async () => {
    const user = userEvent.setup();
    api.getState.mockResolvedValueOnce(ok(round(1, 0, 'AskReddit')));
    api.submitGuess
      .mockResolvedValueOnce(fail(503, 'unavailable'))
      .mockResolvedValueOnce(ok(correct(round(2, 1, 'Next'))));
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Fake' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'r/AskReddit' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fake' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Correct!');
    expect(api.submitGuess).toHaveBeenLastCalledWith({
      questionId: 'q1',
      exists: false,
    });
  });
});
