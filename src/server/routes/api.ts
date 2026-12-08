import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import type { GameView, GuessResult } from '../../shared/api';
import { getGame, startGame, submitGuess } from '../core/game';
import { RATE_LIMITS } from '../core/ratelimit';
import { apiError, handleApiError } from '../http/errors';
import {
  type ApiEnv,
  noStore,
  rateLimit,
  requireUser,
} from '../http/middleware';

const MAX_BODY_BYTES = 1024;

const guessSchema = z
  .object({
    questionId: z.string().regex(/^[a-z0-9-]{1,40}$/),
    exists: z.boolean(),
  })
  .strict();

const readJson = async (req: Request): Promise<unknown> => {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
};

export const api = new Hono<ApiEnv>();

api.onError(handleApiError);
api.use('*', noStore);

api.get('/state', requireUser, async (c) =>
  c.json<GameView>(await getGame(c.get('postId'), c.get('userId')))
);

api.post(
  '/guess',
  requireUser,
  rateLimit('guess', RATE_LIMITS.guess),
  bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: (c) => apiError(c, 413, 'bad_request', 'Request too large'),
  }),
  async (c) => {
    const parsed = guessSchema.safeParse(await readJson(c.req.raw));
    if (!parsed.success) {
      return apiError(c, 400, 'bad_request', 'Invalid guess');
    }
    const { questionId, exists } = parsed.data;
    return c.json<GuessResult>(
      await submitGuess(c.get('postId'), c.get('userId'), questionId, exists)
    );
  }
);

api.post(
  '/new-game',
  requireUser,
  rateLimit('new-game', RATE_LIMITS.newGame),
  async (c) =>
    c.json<GameView>(await startGame(c.get('postId'), c.get('userId')))
);

api.all('*', (c) => apiError(c, 404, 'not_found', 'Not found'));
