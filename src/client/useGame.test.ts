import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ApiErrorCode,
  GameView,
  GuessResult,
  QuestionView,
} from '../shared/api';
import type { ApiResult } from './api';

const api = vi.hoisted(() => ({
  getState: vi.fn(),
  submitGuess: vi.fn(),
  newGame: vi.fn(),
}));
vi.mock('./api', () => api);

import { useGame } from './useGame';

const q1: QuestionView = { id: 'q1', name: 'AskReddit', description: 'Ask.' };
const q2: QuestionView = { id: 'q2', name: 'FakeSub', description: 'Fake.' };

const round1: GameView = {
  status: 'playing',
  round: 1,
  totalRounds: 10,
  score: 0,
  question: q1,
};
const round2: GameView = {
  status: 'playing',
  round: 2,
  totalRounds: 10,
  score: 1,
  question: q2,
};
const finished: GameView = {
  status: 'finished',
  round: 10,
  totalRounds: 10,
  score: 7,
  question: null,
};

const correctToRound2: GuessResult = {
  correct: true,
  exists: true,
  reveal: { name: 'AskReddit', description: 'Ask.', subscribers: 100 },
  game: round2,
};
const lastGuess: GuessResult = {
  correct: false,
  exists: false,
  reveal: null,
  game: finished,
};

const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data });
const fail = <T>(
  status: number,
  code: ApiErrorCode,
  retryAfter?: number
): ApiResult<T> => {
  const error = { status: 'error' as const, code, message: `${code} msg` };
  return retryAfter === undefined
    ? { ok: false, status, error }
    : { ok: false, status, error, retryAfter };
};

const deferred = <T>() => {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

const startOn = async (game: GameView) => {
  api.getState.mockResolvedValueOnce(ok(game));
  const hook = renderHook(() => useGame());
  await waitFor(() =>
    expect(hook.result.current.screen.kind).not.toBe('loading')
  );
  return hook;
};

beforeEach(() => {
  api.getState.mockReset();
  api.submitGuess.mockReset();
  api.newGame.mockReset();
});

describe('loading', () => {
  it('starts in loading, then shows the current question', async () => {
    api.getState.mockResolvedValueOnce(ok(round1));

    const { result } = renderHook(() => useGame());

    expect(result.current.screen).toEqual({ kind: 'loading' });
    await waitFor(() =>
      expect(result.current.screen).toEqual({
        kind: 'question',
        game: round1,
        question: q1,
        pending: false,
      })
    );
    expect(result.current.error).toBeNull();
    expect(api.getState).toHaveBeenCalledTimes(1);
  });

  it('shows the end screen when the game is already finished', async () => {
    const { result } = await startOn(finished);

    expect(result.current.screen).toEqual({ kind: 'finished', game: finished });
  });

  it('shows a failure with the error when loading fails', async () => {
    api.getState.mockResolvedValueOnce(fail(500, 'internal'));

    const { result } = renderHook(() => useGame());

    await waitFor(() =>
      expect(result.current.screen).toEqual({ kind: 'failed' })
    );
    expect(result.current.error).toEqual({
      code: 'internal',
      message: 'internal msg',
    });
  });

  it('reports a logged-out player as unauthorized', async () => {
    api.getState.mockResolvedValueOnce(fail(401, 'unauthorized'));

    const { result } = renderHook(() => useGame());

    await waitFor(() =>
      expect(result.current.screen).toEqual({ kind: 'failed' })
    );
    expect(result.current.error?.code).toBe('unauthorized');
  });

  it('retry reloads the game after a failed load', async () => {
    api.getState
      .mockResolvedValueOnce(fail(503, 'unavailable'))
      .mockResolvedValueOnce(ok(round1));
    const { result } = renderHook(() => useGame());
    await waitFor(() => expect(result.current.screen.kind).toBe('failed'));

    await act(async () => result.current.retry());

    await waitFor(() => expect(result.current.screen.kind).toBe('question'));
    expect(result.current.error).toBeNull();
    expect(api.getState).toHaveBeenCalledTimes(2);
  });
});

describe('guessing', () => {
  it('sends the question id and the guess, pending until the server answers', async () => {
    const { result } = await startOn(round1);
    const reply = deferred<ApiResult<GuessResult>>();
    api.submitGuess.mockReturnValueOnce(reply.promise);

    await act(async () => result.current.guess(true));

    expect(api.submitGuess).toHaveBeenCalledWith({
      questionId: 'q1',
      exists: true,
    });
    expect(result.current.screen).toEqual({
      kind: 'question',
      game: round1,
      question: q1,
      pending: true,
    });

    await act(async () => reply.resolve(ok(correctToRound2)));

    expect(result.current.screen).toEqual({
      kind: 'revealed',
      game: round1,
      question: q1,
      guess: true,
      result: correctToRound2,
    });
  });

  it('sends only one request when guessing twice quickly', async () => {
    const { result } = await startOn(round1);
    api.submitGuess.mockResolvedValue(ok(correctToRound2));

    await act(async () => {
      result.current.guess(true);
      result.current.guess(false);
    });

    expect(api.submitGuess).toHaveBeenCalledTimes(1);
  });

  it('ignores guesses while a reveal is showing', async () => {
    const { result } = await startOn(round1);
    api.submitGuess.mockResolvedValue(ok(correctToRound2));
    await act(async () => result.current.guess(true));

    await act(async () => result.current.guess(false));

    expect(api.submitGuess).toHaveBeenCalledTimes(1);
    expect(result.current.screen.kind).toBe('revealed');
  });

  it('ignores guesses on the end screen', async () => {
    const { result } = await startOn(finished);

    await act(async () => result.current.guess(true));

    expect(api.submitGuess).not.toHaveBeenCalled();
  });
});

describe('next', () => {
  it('moves to the next question from the guess result without refetching', async () => {
    const { result } = await startOn(round1);
    api.submitGuess.mockResolvedValueOnce(ok(correctToRound2));
    await act(async () => result.current.guess(true));

    await act(async () => result.current.next());

    expect(result.current.screen).toEqual({
      kind: 'question',
      game: round2,
      question: q2,
      pending: false,
    });
    expect(api.getState).toHaveBeenCalledTimes(1);
  });

  it('moves to the end screen after the last round', async () => {
    const { result } = await startOn(round1);
    api.submitGuess.mockResolvedValueOnce(ok(lastGuess));
    await act(async () => result.current.guess(true));

    await act(async () => result.current.next());

    expect(result.current.screen).toEqual({ kind: 'finished', game: finished });
  });

  it('does nothing unless a reveal is showing', async () => {
    const { result } = await startOn(round1);

    await act(async () => result.current.next());

    expect(result.current.screen.kind).toBe('question');
  });
});

describe('guess errors', () => {
  it.each<[number, ApiErrorCode]>([
    [409, 'conflict'],
    [404, 'not_found'],
  ])('a %i %s refetches the state and carries on', async (status, code) => {
    const { result } = await startOn(round1);
    api.submitGuess.mockResolvedValueOnce(fail(status, code));
    api.getState.mockResolvedValueOnce(ok(round2));

    await act(async () => result.current.guess(true));

    await waitFor(() =>
      expect(result.current.screen).toEqual({
        kind: 'question',
        game: round2,
        question: q2,
        pending: false,
      })
    );
    expect(result.current.error).toBeNull();
    expect(api.getState).toHaveBeenCalledTimes(2);
  });

  it('keeps the same question when Reddit is unavailable, and retry resends the same guess', async () => {
    const { result } = await startOn(round1);
    api.submitGuess
      .mockResolvedValueOnce(fail(503, 'unavailable'))
      .mockResolvedValueOnce(ok(correctToRound2));

    await act(async () => result.current.guess(false));

    expect(result.current.screen).toEqual({
      kind: 'question',
      game: round1,
      question: q1,
      pending: false,
    });
    expect(result.current.error).toEqual({
      code: 'unavailable',
      message: 'unavailable msg',
    });

    await act(async () => result.current.retry());

    expect(api.submitGuess).toHaveBeenCalledTimes(2);
    expect(api.submitGuess).toHaveBeenLastCalledWith({
      questionId: 'q1',
      exists: false,
    });
    expect(result.current.screen.kind).toBe('revealed');
    expect(result.current.error).toBeNull();
  });

  it('passes on the wait time when rate limited', async () => {
    const { result } = await startOn(round1);
    api.submitGuess.mockResolvedValueOnce(fail(429, 'rate_limited', 5));

    await act(async () => result.current.guess(true));

    expect(result.current.screen.kind).toBe('question');
    expect(result.current.error).toEqual({
      code: 'rate_limited',
      message: 'rate_limited msg',
      retryAfter: 5,
    });
  });

  it('clears the error when the player guesses again', async () => {
    const { result } = await startOn(round1);
    api.submitGuess
      .mockResolvedValueOnce(fail(500, 'internal'))
      .mockResolvedValueOnce(ok(correctToRound2));
    await act(async () => result.current.guess(true));
    expect(result.current.error).not.toBeNull();

    await act(async () => result.current.guess(true));

    expect(result.current.error).toBeNull();
    expect(result.current.screen.kind).toBe('revealed');
  });
});

describe('play again', () => {
  it('starts a new game from the end screen', async () => {
    const { result } = await startOn(finished);
    const reply = deferred<ApiResult<GameView>>();
    api.newGame.mockReturnValueOnce(reply.promise);

    await act(async () => result.current.playAgain());

    expect(result.current.screen).toEqual({ kind: 'loading' });
    await act(async () => reply.resolve(ok(round1)));
    expect(result.current.screen).toEqual({
      kind: 'question',
      game: round1,
      question: q1,
      pending: false,
    });
  });

  it('sends only one request when pressed twice quickly', async () => {
    const { result } = await startOn(finished);
    api.newGame.mockResolvedValue(ok(round1));

    await act(async () => {
      result.current.playAgain();
      result.current.playAgain();
    });

    expect(api.newGame).toHaveBeenCalledTimes(1);
  });

  it('does nothing outside the end screen', async () => {
    const { result } = await startOn(round1);

    await act(async () => result.current.playAgain());

    expect(api.newGame).not.toHaveBeenCalled();
  });

  it('shows a failure if a new game cannot start, and retry tries again', async () => {
    const { result } = await startOn(finished);
    api.newGame
      .mockResolvedValueOnce(fail(429, 'rate_limited', 3))
      .mockResolvedValueOnce(ok(round1));

    await act(async () => result.current.playAgain());

    expect(result.current.screen).toEqual({ kind: 'failed' });
    expect(result.current.error).toEqual({
      code: 'rate_limited',
      message: 'rate_limited msg',
      retryAfter: 3,
    });

    await act(async () => result.current.retry());

    expect(api.newGame).toHaveBeenCalledTimes(2);
    expect(result.current.screen.kind).toBe('question');
  });
});
