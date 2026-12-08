// TEMPORARY playtest probe. Lives only on debug/playtest-probe; never merge.
import { Hono } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import { checkSubredditExists } from '../core/existence';
import { QUESTION_POOL } from '../core/questions';

const EXTRA_NAMES = ['fatpeoplehate', 'The_Donald', 'zzqxv_no_such_sub_8'];

const describeError = (error: unknown) =>
  error instanceof Error
    ? { errorName: error.name, errorMessage: error.message }
    : { errorName: typeof error, errorMessage: String(error) };

const probeName = async (name: string) => {
  let raw;
  try {
    const info = await reddit.getSubredditInfoByName(name);
    raw = {
      ok: true,
      name: info.name,
      type: info.type,
      isNsfw: info.isNsfw,
      isQuarantined: info.isQuarantined,
      subscribers: info.subscribersCount,
      hasDescription: Boolean(info.description?.markdown),
    };
  } catch (error) {
    raw = { ok: false, ...describeError(error) };
  }
  let ours;
  try {
    const result = await checkSubredditExists(name);
    ours = { exists: result.exists, revealed: result.reveal !== null };
  } catch (error) {
    ours = describeError(error);
  }
  return { name, raw, ours };
};

export const debugProbe = new Hono();

debugProbe.get('/', async (c) => {
  const key = `debug:nx:${Date.now()}`;
  const first = await redis.set(key, '1', { nx: true });
  const second = await redis.set(key, '2', { nx: true });
  const stored = await redis.get(key);
  await redis.del(key);

  const results = [];
  for (const entry of QUESTION_POOL) {
    results.push({ kind: entry.kind, ...(await probeName(entry.name)) });
  }
  for (const name of EXTRA_NAMES) {
    results.push({ kind: 'extra', ...(await probeName(name)) });
  }

  return c.json({
    context: {
      hasUserId: Boolean(context.userId),
      hasPostId: Boolean(context.postId),
    },
    randomUUID: typeof globalThis.crypto?.randomUUID,
    redisNx: {
      first: { type: typeof first, value: first },
      second: { type: typeof second, value: second },
      stored,
    },
    pool: results,
  });
});
