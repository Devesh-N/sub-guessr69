import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GAME_TTL_SECONDS,
  GameError,
  getGame,
  startGame,
  submitGuess,
  TOTAL_ROUNDS,
} from './game';
import { checkSubredditExists, RedditUnavailableError } from './existence';
import { findQuestion, QUESTION_POOL } from './questions';
import type { GameView, QuestionView } from '../../shared/api';

const { fake } = await vi.hoisted(async () => {
  const { createFakeRedis } = await import('../test/fakeRedis');
  return { fake: createFakeRedis() };
});

vi.mock('@devvit/web/server', () => ({ redis: fake, reddit: {} }));

vi.mock('./existence', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./existence')>()),
  checkSubredditExists: vi.fn(),
}));

const lookup = vi.mocked(checkSubredditExists);

const POST = 't3_post';
const ALICE = 't2_alice';
const BOB = 't2_bob';
const deps = { now: () => fake.now(), random: Math.random };

const reveal = { name: 'Sub', description: 'desc', subscribers: 1 };

/** Make the live lookup say every subreddit exists (or not). */
const everySubExists = (exists: boolean) => {
  lookup.mockResolvedValue({ exists, reveal: exists ? reveal : null });
};

const currentQuestion = (game: GameView): QuestionView => {
  if (!game.question) throw new Error('expected a current question');
  return game.question;
};

const expectGameError = async (promise: Promise<unknown>, code: string) => {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(GameError);
  expect(error).toMatchObject({ code });
};

beforeEach(async () => {
  await fake.del(...fake.keys());
  lookup.mockReset();
  everySubExists(true);
});

describe('getGame', () => {
  it('starts a new game when there is none', async () => {
    const game = await getGame(POST, ALICE, deps);

    expect(game).toMatchObject({
      status: 'playing',
      round: 1,
      totalRounds: TOTAL_ROUNDS,
      score: 0,
    });
    expect(TOTAL_ROUNDS).toBe(10);
  });

  it('shows only the id, name and description of the current question', async () => {
    const game = await getGame(POST, ALICE, deps);
    const question = currentQuestion(game);
    const entry = findQuestion(question.id);

    expect(Object.keys(game).sort()).toEqual(
      ['question', 'round', 'score', 'status', 'totalRounds'].sort()
    );
    expect(question).toStrictEqual({
      id: entry?.id,
      name: entry?.name,
      description: entry?.description,
    });
  });

  it('returns the same question until it is answered', async () => {
    const first = await getGame(POST, ALICE, deps);
    const second = await getGame(POST, ALICE, deps);

    expect(second).toStrictEqual(first);
  });

  it('keeps games separate per user and per post', async () => {
    const alice = await getGame(POST, ALICE, deps);
    await submitGuess(POST, ALICE, currentQuestion(alice).id, true, deps);

    await expect(getGame(POST, BOB, deps)).resolves.toMatchObject({
      round: 1,
    });
    await expect(getGame('t3_other', ALICE, deps)).resolves.toMatchObject({
      round: 1,
    });
    await expect(getGame(POST, ALICE, deps)).resolves.toMatchObject({
      round: 2,
    });
  });

  it('stores the game under a namespaced key that expires', async () => {
    await getGame(POST, ALICE, deps);

    expect(fake.keys()).toEqual([`game:${POST}:${ALICE}`]);

    fake.advance(GAME_TTL_SECONDS * 1000);
    expect(fake.keys()).toEqual([]);
  });

  it.each([
    ['invalid JSON', '{not json'],
    ['wrong shape', JSON.stringify({ hello: 'world' })],
    [
      'question no longer in the pool',
      JSON.stringify({
        version: 1,
        questionIds: Array.from({ length: 10 }, (_, i) => `q-gone${i}`),
        round: 0,
        score: 0,
      }),
    ],
  ])('starts fresh when stored state has %s', async (_label, stored) => {
    await fake.set(`game:${POST}:${ALICE}`, stored);

    const game = await getGame(POST, ALICE, deps);

    expect(game).toMatchObject({ status: 'playing', round: 1, score: 0 });
    expect(findQuestion(currentQuestion(game).id)).toBeDefined();
  });

  it.each([
    ['', ALICE],
    [POST, ''],
  ])('rejects missing ids (%j, %j)', async (postId, userId) => {
    await expect(getGame(postId, userId, deps)).rejects.toBeInstanceOf(
      RangeError
    );
  });
});

describe('submitGuess', () => {
  it('scores a correct guess and moves to the next question', async () => {
    const game = await getGame(POST, ALICE, deps);
    const question = currentQuestion(game);

    const result = await submitGuess(POST, ALICE, question.id, true, deps);

    expect(result).toMatchObject({
      correct: true,
      exists: true,
      reveal,
      game: { status: 'playing', round: 2, score: 1 },
    });
    expect(currentQuestion(result.game).id).not.toBe(question.id);
    expect(lookup).toHaveBeenCalledWith(findQuestion(question.id)?.name);
  });

  it('does not score an incorrect guess', async () => {
    everySubExists(false);
    const game = await getGame(POST, ALICE, deps);

    const result = await submitGuess(
      POST,
      ALICE,
      currentQuestion(game).id,
      true,
      deps
    );

    expect(result).toMatchObject({
      correct: false,
      exists: false,
      reveal: null,
      game: { round: 2, score: 0 },
    });
  });

  it('rejects a second guess on the same question', async () => {
    const game = await getGame(POST, ALICE, deps);
    const id = currentQuestion(game).id;
    await submitGuess(POST, ALICE, id, true, deps);

    await expectGameError(submitGuess(POST, ALICE, id, true, deps), 'conflict');
    await expect(getGame(POST, ALICE, deps)).resolves.toMatchObject({
      round: 2,
      score: 1,
    });
  });

  it('rejects a question id that is not the current question', async () => {
    const game = await getGame(POST, ALICE, deps);
    const current = currentQuestion(game).id;
    const other = QUESTION_POOL.find((q) => q.id !== current);
    if (!other) throw new Error('pool too small');

    await expectGameError(
      submitGuess(POST, ALICE, other.id, true, deps),
      'conflict'
    );
    await expectGameError(
      submitGuess(POST, ALICE, 'q-nope', true, deps),
      'conflict'
    );
    expect(lookup).not.toHaveBeenCalled();
  });

  it('fails with not_found when there is no game', async () => {
    await expectGameError(
      submitGuess(POST, ALICE, 'q-ab8f3e', true, deps),
      'not_found'
    );
  });

  it('plays 10 distinct questions from the pool, then finishes', async () => {
    let game = await getGame(POST, ALICE, deps);
    const seen = new Set<string>();

    for (let round = 1; round <= TOTAL_ROUNDS; round++) {
      const id = currentQuestion(game).id;
      expect(findQuestion(id)).toBeDefined();
      seen.add(id);
      game = (await submitGuess(POST, ALICE, id, true, deps)).game;
    }

    expect(seen.size).toBe(TOTAL_ROUNDS);
    expect(game).toStrictEqual({
      status: 'finished',
      round: TOTAL_ROUNDS,
      totalRounds: TOTAL_ROUNDS,
      score: TOTAL_ROUNDS,
      question: null,
    });
    await expect(getGame(POST, ALICE, deps)).resolves.toStrictEqual(game);
  });

  it('rejects guesses after the game is finished', async () => {
    let game = await getGame(POST, ALICE, deps);
    let lastId = '';
    for (let round = 1; round <= TOTAL_ROUNDS; round++) {
      lastId = currentQuestion(game).id;
      game = (await submitGuess(POST, ALICE, lastId, true, deps)).game;
    }

    await expectGameError(
      submitGuess(POST, ALICE, lastId, true, deps),
      'conflict'
    );
  });

  it('keeps the round when Reddit is unavailable so the player can retry', async () => {
    const game = await getGame(POST, ALICE, deps);
    const id = currentQuestion(game).id;
    lookup.mockRejectedValueOnce(new RedditUnavailableError(new Error('x')));

    await expect(
      submitGuess(POST, ALICE, id, true, deps)
    ).rejects.toBeInstanceOf(RedditUnavailableError);
    await expect(getGame(POST, ALICE, deps)).resolves.toStrictEqual(game);

    await expect(
      submitGuess(POST, ALICE, id, true, deps)
    ).resolves.toMatchObject({ correct: true, game: { round: 2, score: 1 } });
  });

  it('scores only one of two simultaneous guesses on the same question', async () => {
    const game = await getGame(POST, ALICE, deps);
    const id = currentQuestion(game).id;

    const results = await Promise.allSettled([
      submitGuess(POST, ALICE, id, true, deps),
      submitGuess(POST, ALICE, id, true, deps),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected');
    expect(rejected?.reason).toBeInstanceOf(GameError);
    expect(rejected?.reason).toMatchObject({ code: 'conflict' });
    await expect(getGame(POST, ALICE, deps)).resolves.toMatchObject({
      round: 2,
      score: 1,
    });
  });
});

describe('startGame', () => {
  it('replaces the current game with a fresh one', async () => {
    const game = await getGame(POST, ALICE, deps);
    await submitGuess(POST, ALICE, currentQuestion(game).id, true, deps);

    const fresh = await startGame(POST, ALICE, deps);

    expect(fresh).toMatchObject({ status: 'playing', round: 1, score: 0 });
    await expect(getGame(POST, ALICE, deps)).resolves.toStrictEqual(fresh);
  });

  it('uses the injected random source to pick questions', async () => {
    const a = await startGame(POST, ALICE, { ...deps, random: () => 0 });
    const b = await startGame(POST, BOB, { ...deps, random: () => 0 });
    const c = await startGame(POST, ALICE, { ...deps, random: () => 0.999 });

    expect(currentQuestion(a).id).toBe(currentQuestion(b).id);
    expect(currentQuestion(c).id).not.toBe(currentQuestion(a).id);
  });
});
