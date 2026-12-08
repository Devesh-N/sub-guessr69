import { describe, expectTypeOf, it } from 'vitest';
import type {
  ApiError,
  ApiErrorCode,
  GameView,
  GuessRequest,
  GuessResult,
  QuestionView,
  SubredditReveal,
} from './api';

describe('shared api types', () => {
  it('QuestionView only exposes what the player may see before guessing', () => {
    expectTypeOf<keyof QuestionView>().toEqualTypeOf<
      'id' | 'name' | 'description'
    >();
  });

  it('GuessRequest sends an opaque question id and a boolean, never a name', () => {
    expectTypeOf<GuessRequest>().toEqualTypeOf<{
      questionId: string;
      exists: boolean;
    }>();
  });

  it('GameView carries progress and the current question', () => {
    expectTypeOf<GameView>().toEqualTypeOf<{
      status: 'playing' | 'finished';
      round: number;
      totalRounds: number;
      score: number;
      question: QuestionView | null;
    }>();
  });

  it('GuessResult reveals the truth only after a guess', () => {
    expectTypeOf<GuessResult>().toEqualTypeOf<{
      correct: boolean;
      exists: boolean;
      reveal: SubredditReveal | null;
      game: GameView;
    }>();
  });

  it('SubredditReveal holds real subreddit details', () => {
    expectTypeOf<SubredditReveal>().toEqualTypeOf<{
      name: string;
      description: string;
      subscribers: number;
      /** Present only when Reddit has banned the subreddit. */
      banned?: true;
    }>();
  });

  it('ApiError uses a fixed set of codes', () => {
    expectTypeOf<ApiErrorCode>().toEqualTypeOf<
      | 'unauthorized'
      | 'bad_request'
      | 'not_found'
      | 'conflict'
      | 'rate_limited'
      | 'unavailable'
      | 'internal'
    >();
    expectTypeOf<ApiError>().toEqualTypeOf<{
      status: 'error';
      code: ApiErrorCode;
      message: string;
    }>();
  });
});
