import { redis } from '@devvit/web/server';
import { z } from 'zod';
import type { GameView, GuessResult } from '../../shared/api';
import { checkSubredditExists, type ExistenceResult } from './existence';
import { findQuestion, QUESTION_POOL, toQuestionView } from './questions';

export const TOTAL_ROUNDS = 10;
export const GAME_TTL_SECONDS = 30 * 24 * 60 * 60;

export type GameDeps = {
  now: () => number;
  random: () => number;
};

const defaultDeps: GameDeps = { now: Date.now, random: Math.random };

export type GameErrorCode = 'not_found' | 'conflict';

export class GameError extends Error {
  override name = 'GameError';

  constructor(
    readonly code: GameErrorCode,
    message: string
  ) {
    super(message);
  }
}

const storedGameSchema = z
  .object({
    version: z.literal(1),
    gameId: z.string().min(1),
    questionIds: z.array(z.string()).length(TOTAL_ROUNDS),
    /** Index of the current question; TOTAL_ROUNDS once finished. */
    round: z.number().int().min(0).max(TOTAL_ROUNDS),
    score: z.number().int().min(0).max(TOTAL_ROUNDS),
  })
  .strict()
  .refine((game) => game.score <= game.round)
  .refine((game) => new Set(game.questionIds).size === TOTAL_ROUNDS)
  .refine((game) => game.questionIds.every((id) => findQuestion(id)));

type StoredGame = z.infer<typeof storedGameSchema>;

const SAFE_ID = /^[A-Za-z0-9_]+$/;

const assertIds = (postId: string, userId: string) => {
  if (!SAFE_ID.test(postId) || !SAFE_ID.test(userId)) {
    throw new RangeError('postId and userId must be non-empty ids');
  }
};

const gameKey = (postId: string, userId: string) => `game:${postId}:${userId}`;

const claimKey = (postId: string, userId: string, game: StoredGame) =>
  `${gameKey(postId, userId)}:claim:${game.gameId}:${game.round}`;

const expiresAt = (deps: GameDeps) =>
  new Date(deps.now() + GAME_TTL_SECONDS * 1000);

const isFinished = (game: StoredGame) => game.round >= TOTAL_ROUNDS;

const sameRound = (a: StoredGame | null, b: StoredGame) =>
  a !== null && a.gameId === b.gameId && a.round === b.round;

/** Fisher-Yates shuffle of the pool, keeping the first TOTAL_ROUNDS ids. */
const pickQuestionIds = (random: () => number): string[] => {
  const ids = QUESTION_POOL.map((entry) => entry.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = ids[i];
    const b = ids[j];
    if (a !== undefined && b !== undefined) {
      ids[i] = b;
      ids[j] = a;
    }
  }
  return ids.slice(0, TOTAL_ROUNDS);
};

const toView = (game: StoredGame): GameView => {
  const finished = isFinished(game);
  const entry = finished
    ? undefined
    : findQuestion(game.questionIds[game.round] ?? '');
  return {
    status: finished ? 'finished' : 'playing',
    round: Math.min(game.round + 1, TOTAL_ROUNDS),
    totalRounds: TOTAL_ROUNDS,
    score: game.score,
    question: entry ? toQuestionView(entry) : null,
  };
};

/** Loads the stored game; corrupt or outdated state counts as no game. */
const load = async (
  postId: string,
  userId: string
): Promise<StoredGame | null> => {
  const raw = await redis.get(gameKey(postId, userId));
  if (!raw) return null;
  try {
    const parsed = storedGameSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

const save = async (
  postId: string,
  userId: string,
  game: StoredGame,
  deps: GameDeps
) => {
  await redis.set(gameKey(postId, userId), JSON.stringify(game), {
    expiration: expiresAt(deps),
  });
};

export const startGame = async (
  postId: string,
  userId: string,
  deps: GameDeps = defaultDeps
): Promise<GameView> => {
  assertIds(postId, userId);
  const game: StoredGame = {
    version: 1,
    gameId: crypto.randomUUID(),
    questionIds: pickQuestionIds(deps.random),
    round: 0,
    score: 0,
  };
  await save(postId, userId, game, deps);
  return toView(game);
};

export const getGame = async (
  postId: string,
  userId: string,
  deps: GameDeps = defaultDeps
): Promise<GameView> => {
  assertIds(postId, userId);
  const game = await load(postId, userId);
  return game ? toView(game) : startGame(postId, userId, deps);
};

export const submitGuess = async (
  postId: string,
  userId: string,
  questionId: string,
  guess: boolean,
  deps: GameDeps = defaultDeps
): Promise<GuessResult> => {
  assertIds(postId, userId);

  const game = await load(postId, userId);
  if (!game) {
    throw new GameError('not_found', 'No game in progress');
  }
  const entry = findQuestion(game.questionIds[game.round] ?? '');
  if (isFinished(game) || !entry || entry.id !== questionId) {
    throw new GameError('conflict', 'Not the current question');
  }

  // Only one guess per round may proceed, even if requests race.
  const claim = claimKey(postId, userId, game);
  const claimed = await redis.set(claim, '1', {
    nx: true,
    expiration: expiresAt(deps),
  });
  if (!claimed) {
    throw new GameError('conflict', 'Question already answered');
  }

  let result: ExistenceResult;
  try {
    if (!sameRound(await load(postId, userId), game)) {
      throw new GameError('conflict', 'Game changed');
    }
    result = await checkSubredditExists(entry.name);
  } catch (error) {
    await redis.del(claim);
    throw error;
  }

  // A restart while Reddit was answering wins over this guess.
  if (!sameRound(await load(postId, userId), game)) {
    throw new GameError('conflict', 'Game changed');
  }

  const correct = guess === result.exists;
  const next: StoredGame = {
    ...game,
    round: game.round + 1,
    score: game.score + (correct ? 1 : 0),
  };
  await save(postId, userId, next, deps);

  return {
    correct,
    exists: result.exists,
    reveal: result.reveal,
    game: toView(next),
  };
};
