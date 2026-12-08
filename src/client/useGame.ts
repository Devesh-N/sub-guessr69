import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ApiErrorCode,
  GameView,
  GuessResult,
  QuestionView,
} from '../shared/api';
import { getState, newGame, submitGuess, type ApiResult } from './api';

export type GameScreen =
  | { kind: 'loading' }
  | {
      kind: 'question';
      game: GameView;
      question: QuestionView;
      /** True while a guess is on its way to the server. */
      pending: boolean;
    }
  | {
      kind: 'revealed';
      /** The game as it was when the question was asked. */
      game: GameView;
      question: QuestionView;
      guess: boolean;
      result: GuessResult;
    }
  | { kind: 'finished'; game: GameView }
  /** Nothing to show: loading or starting a game failed. See `error`. */
  | { kind: 'failed' };

export type GameError = {
  code: ApiErrorCode;
  message: string;
  /** Seconds to wait, when the server said so. */
  retryAfter?: number;
};

export type UseGame = {
  screen: GameScreen;
  error: GameError | null;
  /** Guess whether the current subreddit exists. Ignored unless a question is showing and idle. */
  guess: (exists: boolean) => void;
  /** Leave the reveal for the next question or the end screen. */
  next: () => void;
  /** Start a new game from the end screen. */
  playAgain: () => void;
  /** Repeat whatever last failed (load, guess or new game). */
  retry: () => void;
};

type State = { screen: GameScreen; error: GameError | null };

type Action =
  { type: 'load' } | { type: 'newGame' } | { type: 'guess'; exists: boolean };

type FetchAction = Extract<Action, { type: 'load' | 'newGame' }>;

const requestFor = (action: FetchAction): Promise<ApiResult<GameView>> =>
  action.type === 'load' ? getState() : newGame();

const screenFor = (game: GameView): GameScreen =>
  game.status === 'playing' && game.question !== null
    ? { kind: 'question', game, question: game.question, pending: false }
    : { kind: 'finished', game };

const errorFrom = <T>(
  result: Extract<ApiResult<T>, { ok: false }>
): GameError => {
  const { code, message } = result.error;
  return result.retryAfter === undefined
    ? { code, message }
    : { code, message, retryAfter: result.retryAfter };
};

/** Server says the round moved on or the game is gone: resync and carry on. */
const isStale = (code: ApiErrorCode) =>
  code === 'conflict' || code === 'not_found';

export const useGame = (): UseGame => {
  const [state, setState] = useState<State>({
    screen: { kind: 'loading' },
    error: null,
  });
  // Mirrors of state that callbacks can read synchronously, so two clicks in
  // the same tick can't both start a request.
  const current = useRef(state);
  const busy = useRef(false);
  const lastFailed = useRef<Action | null>(null);

  const update = useCallback((next: State) => {
    current.current = next;
    setState(next);
  }, []);

  /** Apply the outcome of loading or starting a game. */
  const settleFetch = useCallback(
    (action: FetchAction, result: ApiResult<GameView>) => {
      busy.current = false;
      if (result.ok) {
        lastFailed.current = null;
        update({ screen: screenFor(result.data), error: null });
      } else {
        lastFailed.current = action;
        update({ screen: { kind: 'failed' }, error: errorFrom(result) });
      }
    },
    [update]
  );

  /**
   * Load the game or start a fresh one. Callers show the loading screen first
   * when needed; state only changes once the request settles.
   */
  const fetchGame = useCallback(
    (action: FetchAction): Promise<void> => {
      if (busy.current) return Promise.resolve();
      busy.current = true;
      return requestFor(action).then((result) => settleFetch(action, result));
    },
    [settleFetch]
  );

  const sendGuess = useCallback(
    async (action: Extract<Action, { type: 'guess' }>) => {
      const screen = current.current.screen;
      if (busy.current || screen.kind !== 'question') return;
      busy.current = true;
      update({ screen: { ...screen, pending: true }, error: null });

      const result = await submitGuess({
        questionId: screen.question.id,
        exists: action.exists,
      });
      busy.current = false;

      if (result.ok) {
        lastFailed.current = null;
        update({
          screen: {
            kind: 'revealed',
            game: screen.game,
            question: screen.question,
            guess: action.exists,
            result: result.data,
          },
          error: null,
        });
      } else if (isStale(result.error.code)) {
        await fetchGame({ type: 'load' });
      } else {
        lastFailed.current = action;
        update({
          screen: { ...screen, pending: false },
          error: errorFrom(result),
        });
      }
    },
    [update, fetchGame]
  );

  // Initial load. Inlined (rather than calling fetchGame) so that, as the
  // react-hooks lint rule requires, state is only set from the promise
  // callback. The busy check also stops StrictMode's double mount from
  // fetching twice.
  useEffect(() => {
    if (busy.current) return;
    busy.current = true;
    const action: FetchAction = { type: 'load' };
    void requestFor(action).then((result) => settleFetch(action, result));
  }, [settleFetch]);

  const guess = useCallback(
    (exists: boolean) => {
      void sendGuess({ type: 'guess', exists });
    },
    [sendGuess]
  );

  const next = useCallback(() => {
    const screen = current.current.screen;
    if (screen.kind !== 'revealed') return;
    update({ screen: screenFor(screen.result.game), error: null });
  }, [update]);

  const showLoading = useCallback(() => {
    update({ screen: { kind: 'loading' }, error: null });
  }, [update]);

  const playAgain = useCallback(() => {
    if (busy.current || current.current.screen.kind !== 'finished') return;
    showLoading();
    void fetchGame({ type: 'newGame' });
  }, [fetchGame, showLoading]);

  const retry = useCallback(() => {
    const action = lastFailed.current;
    if (busy.current || action === null) return;
    if (action.type === 'guess') {
      void sendGuess(action);
    } else {
      showLoading();
      void fetchGame(action);
    }
  }, [sendGuess, fetchGame, showLoading]);

  return {
    screen: state.screen,
    error: state.error,
    guess,
    next,
    playAgain,
    retry,
  };
};
