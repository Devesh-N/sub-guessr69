import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ApiError,
  ApiErrorCode,
  GameView,
  GuessRequest,
  GuessResult,
} from '../shared/api';
import { getState, newGame, submitGuess } from './api';

const fetchMock = vi.fn<typeof fetch>();

const jsonResponse = (
  status: number,
  body: unknown,
  headers: Record<string, string> = {}
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

const textResponse = (
  status: number,
  body: string,
  headers: Record<string, string> = {}
) => new Response(body, { status, headers });

const playing: GameView = {
  status: 'playing',
  round: 3,
  totalRounds: 10,
  score: 2,
  question: { id: 'a1b2c3', name: 'AskReddit', description: 'Ask anything.' },
};

const finished: GameView = {
  status: 'finished',
  round: 10,
  totalRounds: 10,
  score: 7,
  question: null,
};

const guessResult: GuessResult = {
  correct: true,
  exists: true,
  reveal: {
    name: 'AskReddit',
    description: 'Ask anything.',
    subscribers: 1500000,
  },
  game: playing,
};

const lastCall = () => {
  const call = fetchMock.mock.calls.at(-1);
  if (call === undefined) throw new Error('fetch was not called');
  const [input, init] = call;
  return { url: String(input), init };
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getState', () => {
  it('GETs /api/state and returns the game', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, playing));

    const result = await getState();

    expect(result).toEqual({ ok: true, data: playing });
    const { url, init } = lastCall();
    expect(url).toBe('/api/state');
    expect(init?.method ?? 'GET').toBe('GET');
    expect(init?.body).toBeUndefined();
  });

  it('accepts a finished game with no question', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, finished));

    expect(await getState()).toEqual({ ok: true, data: finished });
  });
});

describe('submitGuess', () => {
  it('POSTs the guess as JSON to /api/guess and returns the result', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, guessResult));

    const result = await submitGuess({ questionId: 'a1b2c3', exists: true });

    expect(result).toEqual({ ok: true, data: guessResult });
    const { url, init } = lastCall();
    expect(url).toBe('/api/guess');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('Content-Type')).toBe(
      'application/json'
    );
  });

  it('sends exactly { questionId, exists } and nothing else', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, guessResult));
    const withExtras = {
      questionId: 'a1b2c3',
      exists: false,
      name: 'AskReddit',
    };
    const request: GuessRequest = withExtras;

    await submitGuess(request);

    const body: unknown = JSON.parse(String(lastCall().init?.body));
    expect(body).toStrictEqual({ questionId: 'a1b2c3', exists: false });
  });

  it('keeps the banned flag on a banned reveal', async () => {
    const banned: GuessResult = {
      ...guessResult,
      reveal: { name: 'gone', description: '', subscribers: 0, banned: true },
    };
    fetchMock.mockResolvedValue(jsonResponse(200, banned));

    expect(await submitGuess({ questionId: 'x', exists: true })).toEqual({
      ok: true,
      data: banned,
    });
  });

  it('does not add a banned flag to a normal reveal', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, guessResult));

    const result = await submitGuess({ questionId: 'x', exists: true });

    if (!result.ok || result.data.reveal === null) {
      throw new Error('expected a reveal');
    }
    expect('banned' in result.data.reveal).toBe(false);
  });

  it('accepts a null reveal (missing or hidden subreddit)', async () => {
    const hidden: GuessResult = {
      correct: false,
      exists: false,
      reveal: null,
      game: finished,
    };
    fetchMock.mockResolvedValue(jsonResponse(200, hidden));

    expect(await submitGuess({ questionId: 'x', exists: true })).toEqual({
      ok: true,
      data: hidden,
    });
  });
});

describe('newGame', () => {
  it('POSTs to /api/new-game with no body and returns the new game', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, playing));

    const result = await newGame();

    expect(result).toEqual({ ok: true, data: playing });
    const { url, init } = lastCall();
    expect(url).toBe('/api/new-game');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBeUndefined();
  });
});

describe('API errors', () => {
  it.each<[number, ApiErrorCode]>([
    [401, 'unauthorized'],
    [400, 'bad_request'],
    [413, 'bad_request'],
    [404, 'not_found'],
    [409, 'conflict'],
    [429, 'rate_limited'],
    [503, 'unavailable'],
    [500, 'internal'],
  ])('passes through a %i %s error', async (status, code) => {
    const error: ApiError = { status: 'error', code, message: 'nope' };
    fetchMock.mockResolvedValue(jsonResponse(status, error));

    expect(await getState()).toEqual({ ok: false, status, error });
  });

  it('works the same for every endpoint', async () => {
    const error: ApiError = {
      status: 'error',
      code: 'conflict',
      message: 'stale',
    };
    fetchMock.mockImplementation(async () => jsonResponse(409, error));

    const expected = { ok: false, status: 409, error };
    expect(await submitGuess({ questionId: 'x', exists: true })).toEqual(
      expected
    );
    expect(await newGame()).toEqual(expected);
  });

  describe('Retry-After', () => {
    const rateLimited: ApiError = {
      status: 'error',
      code: 'rate_limited',
      message: 'slow down',
    };

    it('parses whole seconds', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse(429, rateLimited, { 'Retry-After': '7' })
      );

      expect(await getState()).toEqual({
        ok: false,
        status: 429,
        error: rateLimited,
        retryAfter: 7,
      });
    });

    it.each([
      ['missing', undefined],
      ['not a number', 'soon'],
      ['negative', '-1'],
      ['fractional', '1.5'],
      ['an HTTP date', 'Wed, 21 Oct 2026 07:28:00 GMT'],
    ])('is left out when %s', async (_label, header) => {
      fetchMock.mockResolvedValue(
        jsonResponse(
          429,
          rateLimited,
          header === undefined ? {} : { 'Retry-After': header }
        )
      );

      const result = await getState();

      expect(result.ok).toBe(false);
      expect('retryAfter' in result).toBe(false);
    });
  });
});

describe('unexpected responses', () => {
  it('treats malformed JSON on success as internal', async () => {
    fetchMock.mockResolvedValue(textResponse(200, '{not json'));

    expect(await getState()).toEqual({
      ok: false,
      status: 200,
      error: { status: 'error', code: 'internal', message: expect.any(String) },
    });
  });

  it('treats a success body of the wrong shape as internal', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { status: 'playing' }));

    expect(await getState()).toEqual({
      ok: false,
      status: 200,
      error: { status: 'error', code: 'internal', message: expect.any(String) },
    });
  });

  it('rejects a reveal with an unexpected banned value', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        ...guessResult,
        reveal: { ...guessResult.reveal, banned: false },
      })
    );

    const result = await submitGuess({ questionId: 'x', exists: true });

    expect(result.ok).toBe(false);
  });

  it.each<[number, ApiErrorCode]>([
    [401, 'unauthorized'],
    [404, 'not_found'],
    [409, 'conflict'],
    [429, 'rate_limited'],
    [502, 'unavailable'],
    [503, 'unavailable'],
    [504, 'unavailable'],
    [500, 'internal'],
    [418, 'internal'],
  ])(
    'falls back to the status code when a %i body is not an ApiError',
    async (status, code) => {
      fetchMock.mockResolvedValue(textResponse(status, '<html>oops</html>'));

      expect(await getState()).toEqual({
        ok: false,
        status,
        error: { status: 'error', code, message: expect.any(String) },
      });
    }
  );

  it('falls back when an error body is JSON but not an ApiError', async () => {
    fetchMock.mockResolvedValue(jsonResponse(503, { error: 'down' }));

    expect(await getState()).toEqual({
      ok: false,
      status: 503,
      error: {
        status: 'error',
        code: 'unavailable',
        message: expect.any(String),
      },
    });
  });

  it('keeps Retry-After on a non-JSON 429', async () => {
    fetchMock.mockResolvedValue(
      textResponse(429, 'Too Many Requests', { 'Retry-After': '30' })
    );

    expect(await getState()).toMatchObject({
      ok: false,
      status: 429,
      error: { code: 'rate_limited' },
      retryAfter: 30,
    });
  });

  it('reports a network failure as unavailable with status 0', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await submitGuess({ questionId: 'x', exists: true })).toEqual({
      ok: false,
      status: 0,
      error: {
        status: 'error',
        code: 'unavailable',
        message: expect.any(String),
      },
    });
  });

  it('gives every fallback error a non-empty message', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const result = await getState();

    if (result.ok) throw new Error('expected an error');
    expect(result.error.message.length).toBeGreaterThan(0);
  });
});
