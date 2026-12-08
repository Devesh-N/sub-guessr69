import * as z from 'zod/mini';
import type {
  ApiError,
  ApiErrorCode,
  GameView,
  GuessRequest,
  GuessResult,
  SubredditReveal,
} from '../shared/api';

/**
 * Every call resolves (never throws) to either the data or an error the UI can
 * act on. `status` is the HTTP status, or 0 when the request never got a
 * response. `retryAfter` (seconds) is set only when the server sent a valid
 * `Retry-After` header.
 */
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: ApiError; retryAfter?: number };

// Mapped type: the compiler forces this to list every ApiErrorCode exactly.
const API_ERROR_CODES: { [K in ApiErrorCode]: K } = {
  unauthorized: 'unauthorized',
  bad_request: 'bad_request',
  not_found: 'not_found',
  conflict: 'conflict',
  rate_limited: 'rate_limited',
  unavailable: 'unavailable',
  internal: 'internal',
};

const questionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
});

const gameSchema = z.object({
  status: z.enum(['playing', 'finished']),
  round: z.number(),
  totalRounds: z.number(),
  score: z.number(),
  question: z.nullable(questionSchema),
});

const revealSchema = z.object({
  name: z.string(),
  description: z.string(),
  subscribers: z.number(),
  banned: z.optional(z.literal(true)),
});

const guessResultSchema = z.object({
  correct: z.boolean(),
  exists: z.boolean(),
  reveal: z.nullable(revealSchema),
  game: gameSchema,
});

const apiErrorSchema = z.object({
  status: z.literal('error'),
  code: z.enum(API_ERROR_CODES),
  message: z.string(),
});

const FALLBACK_MESSAGES: Record<ApiErrorCode, string> = {
  unauthorized: 'Log in to play.',
  bad_request: 'Something went wrong with that request.',
  not_found: 'No game found.',
  conflict: 'That round has moved on.',
  rate_limited: 'Slow down a little.',
  unavailable: "Can't reach Reddit right now. Try again.",
  internal: 'Something went wrong.',
};

const fallbackError = (code: ApiErrorCode): ApiError => ({
  status: 'error',
  code,
  message: FALLBACK_MESSAGES[code],
});

const codeForStatus = (status: number): ApiErrorCode => {
  switch (status) {
    case 400:
    case 413:
      return 'bad_request';
    case 401:
      return 'unauthorized';
    case 404:
      return 'not_found';
    case 409:
      return 'conflict';
    case 429:
      return 'rate_limited';
    case 502:
    case 503:
    case 504:
      return 'unavailable';
    default:
      return 'internal';
  }
};

/** Whole, non-negative seconds only; HTTP dates and anything else are ignored. */
const parseRetryAfter = (header: string | null): number | undefined =>
  header !== null && /^\d+$/.test(header.trim())
    ? Number(header.trim())
    : undefined;

const parseGame = (json: unknown): GameView | undefined => {
  const parsed = gameSchema.safeParse(json);
  return parsed.success ? parsed.data : undefined;
};

// Rebuilt by hand so `banned` is absent rather than `undefined`.
const toReveal = (reveal: z.infer<typeof revealSchema>): SubredditReveal => {
  const { name, description, subscribers } = reveal;
  return reveal.banned === true
    ? { name, description, subscribers, banned: true }
    : { name, description, subscribers };
};

const parseGuessResult = (json: unknown): GuessResult | undefined => {
  const parsed = guessResultSchema.safeParse(json);
  if (!parsed.success) return undefined;
  const { reveal, ...rest } = parsed.data;
  return { ...rest, reveal: reveal === null ? null : toReveal(reveal) };
};

const failure = <T>(
  status: number,
  error: ApiError,
  retryAfter?: number
): ApiResult<T> =>
  retryAfter === undefined
    ? { ok: false, status, error }
    : { ok: false, status, error, retryAfter };

const call = async <T>(
  path: string,
  init: RequestInit,
  parse: (json: unknown) => T | undefined
): Promise<ApiResult<T>> => {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    return failure(0, fallbackError('unavailable'));
  }

  let json: unknown;
  let isJson = true;
  try {
    json = await response.json();
  } catch {
    isJson = false;
  }

  if (response.ok) {
    const data = isJson ? parse(json) : undefined;
    return data === undefined
      ? failure(response.status, fallbackError('internal'))
      : { ok: true, data };
  }

  const apiError = isJson ? apiErrorSchema.safeParse(json) : undefined;
  return failure(
    response.status,
    apiError?.success
      ? apiError.data
      : fallbackError(codeForStatus(response.status)),
    parseRetryAfter(response.headers.get('Retry-After'))
  );
};

export const getState = (): Promise<ApiResult<GameView>> =>
  call('/api/state', { method: 'GET' }, parseGame);

export const submitGuess = (
  request: GuessRequest
): Promise<ApiResult<GuessResult>> =>
  call(
    '/api/guess',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Pick the fields explicitly so nothing else can ever be sent.
      body: JSON.stringify({
        questionId: request.questionId,
        exists: request.exists,
      }),
    },
    parseGuessResult
  );

export const newGame = (): Promise<ApiResult<GameView>> =>
  call('/api/new-game', { method: 'POST' }, parseGame);
