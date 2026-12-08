import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import {
  checkSubredditExists,
  RedditUnavailableError,
} from '../core/existence';
import { RATE_LIMITS } from '../core/ratelimit';

const { fake, ctx } = await vi.hoisted(async () => {
  const { createFakeRedis } = await import('../test/fakeRedis');
  const ctx: { userId: string | undefined; postId: string | undefined } = {
    userId: undefined,
    postId: undefined,
  };
  return { fake: createFakeRedis(), ctx };
});

vi.mock('@devvit/web/server', () => ({
  redis: fake,
  reddit: {},
  context: ctx,
}));

vi.mock('../core/existence', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../core/existence')>()),
  checkSubredditExists: vi.fn(),
}));

const lookup = vi.mocked(checkSubredditExists);
const reveal = { name: 'Sub', description: 'desc', subscribers: 1 };

const app = createApp();

const getState = () => app.request('/api/state');

const post = (path: string, body?: unknown, raw?: string) =>
  app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });

const guess = (body: unknown) => post('/api/guess', body);

const currentQuestionId = async (): Promise<string> => {
  const body = await (await getState()).json();
  return body.question.id;
};

const expectApiError = async (res: Response, status: number, code: string) => {
  expect(res.status).toBe(status);
  const body = await res.json();
  expect(body).toStrictEqual({
    status: 'error',
    code,
    message: expect.any(String),
  });
  expect(body.message).not.toMatch(/\bat\s.+:\d+/);
  return body;
};

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-08T12:00:00Z'));
  await fake.del(...fake.keys());
  ctx.userId = 't2_alice';
  ctx.postId = 't3_post';
  lookup.mockReset();
  lookup.mockResolvedValue({ exists: true, reveal });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('GET /api/state', () => {
  it('returns the game without the answer', async () => {
    const res = await getState();

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      status: 'playing',
      round: 1,
      totalRounds: 10,
      score: 0,
    });
    expect(Object.keys(body.question).sort()).toEqual([
      'description',
      'id',
      'name',
    ]);
  });

  it('is never cached', async () => {
    const res = await getState();

    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('requires a logged-in user', async () => {
    ctx.userId = undefined;

    await expectApiError(await getState(), 401, 'unauthorized');
  });

  it('requires a post', async () => {
    ctx.postId = undefined;

    await expectApiError(await getState(), 400, 'bad_request');
  });
});

describe('POST /api/guess', () => {
  it('scores a guess on the current question', async () => {
    const questionId = await currentQuestionId();

    const res = await guess({ questionId, exists: true });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      correct: true,
      exists: true,
      reveal,
      game: { round: 2, score: 1 },
    });
  });

  it('requires a logged-in user and never calls Reddit', async () => {
    const questionId = await currentQuestionId();
    ctx.userId = undefined;

    await expectApiError(
      await guess({ questionId, exists: true }),
      401,
      'unauthorized'
    );
    expect(lookup).not.toHaveBeenCalled();
  });

  it.each([
    ['a missing body', undefined],
    ['null', null],
    ['an array', []],
    ['a missing guess', { questionId: 'q-ab8f3e' }],
    ['a missing question id', { exists: true }],
    ['a string guess', { questionId: 'q-ab8f3e', exists: 'true' }],
    ['a numeric question id', { questionId: 42, exists: true }],
    ['a path-like question id', { questionId: '../etc', exists: true }],
    [
      'an overlong question id',
      { questionId: `q-${'a'.repeat(60)}`, exists: true },
    ],
    [
      'a subreddit name smuggled in',
      { questionId: 'q-ab8f3e', exists: true, name: 'AskReddit' },
    ],
  ])('rejects %s', async (_label, body) => {
    await currentQuestionId();

    await expectApiError(await guess(body), 400, 'bad_request');
    expect(lookup).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON', async () => {
    await expectApiError(
      await post('/api/guess', undefined, '{"questionId":'),
      400,
      'bad_request'
    );
  });

  it('rejects oversized bodies', async () => {
    const res = await post(
      '/api/guess',
      undefined,
      JSON.stringify({
        questionId: 'q-ab8f3e',
        exists: true,
        padding: 'x'.repeat(4096),
      })
    );

    await expectApiError(res, 413, 'bad_request');
  });

  it('returns 404 when there is no game yet', async () => {
    await expectApiError(
      await guess({ questionId: 'q-ab8f3e', exists: true }),
      404,
      'not_found'
    );
  });

  it('returns 409 for a question that is not current', async () => {
    const questionId = await currentQuestionId();
    await guess({ questionId, exists: true });

    await expectApiError(
      await guess({ questionId, exists: true }),
      409,
      'conflict'
    );
  });

  it('returns 503 when Reddit is unavailable', async () => {
    const questionId = await currentQuestionId();
    lookup.mockRejectedValue(new RedditUnavailableError(new Error('x')));

    await expectApiError(
      await guess({ questionId, exists: true }),
      503,
      'unavailable'
    );
  });

  it('hides unexpected errors behind a generic 500', async () => {
    const questionId = await currentQuestionId();
    lookup.mockRejectedValue(new Error('db password is hunter2'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    const body = await expectApiError(
      await guess({ questionId, exists: true }),
      500,
      'internal'
    );

    expect(body.message).not.toContain('hunter2');
    expect(log).toHaveBeenCalled();
  });

  it('rate limits per user, even invalid requests', async () => {
    for (let i = 0; i < RATE_LIMITS.guess.limit; i++) {
      await guess({});
    }

    const res = await guess({});
    await expectApiError(res, 429, 'rate_limited');
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);

    ctx.userId = 't2_bob';
    expect((await guess({})).status).toBe(400);
  });
});

describe('POST /api/new-game', () => {
  it('starts a fresh game', async () => {
    const questionId = await currentQuestionId();
    await guess({ questionId, exists: true });

    const res = await post('/api/new-game');

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      status: 'playing',
      round: 1,
      score: 0,
    });
  });

  it('requires a logged-in user', async () => {
    ctx.userId = undefined;

    await expectApiError(await post('/api/new-game'), 401, 'unauthorized');
  });

  it('is rate limited', async () => {
    for (let i = 0; i < RATE_LIMITS.newGame.limit; i++) {
      expect((await post('/api/new-game')).status).toBe(200);
    }

    await expectApiError(await post('/api/new-game'), 429, 'rate_limited');
  });
});

describe('unknown api routes', () => {
  it('return a JSON 404', async () => {
    await expectApiError(await app.request('/api/nope'), 404, 'not_found');
  });

  it('do not expose a name lookup', async () => {
    for (const path of ['/api/check', '/api/exists', '/api/lookup']) {
      expect((await post(path, { name: 'AskReddit' })).status).toBe(404);
    }
    expect(lookup).not.toHaveBeenCalled();
  });
});
