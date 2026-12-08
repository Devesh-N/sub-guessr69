import { redis } from '@devvit/web/server';

export type RateLimitRule = {
  limit: number;
  windowSeconds: number;
};

export type RateLimitResult = {
  allowed: boolean;
  /** Seconds until the current window ends; 0 when allowed. */
  retryAfterSeconds: number;
};

export const RATE_LIMITS = {
  guess: { limit: 30, windowSeconds: 60 },
  newGame: { limit: 10, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitRule>;

const isPositiveInteger = (n: number) => Number.isInteger(n) && n > 0;

/**
 * Fixed-window rate limit per user and action. Throws if redis fails,
 * so callers fail closed.
 */
export const checkRateLimit = async (
  action: string,
  userId: string,
  rule: RateLimitRule,
  now: number = Date.now()
): Promise<RateLimitResult> => {
  if (!action || !userId) {
    throw new RangeError('action and userId are required');
  }
  if (
    !isPositiveInteger(rule.limit) ||
    !isPositiveInteger(rule.windowSeconds)
  ) {
    throw new RangeError('limit and windowSeconds must be positive integers');
  }

  const windowMs = rule.windowSeconds * 1000;
  const windowIndex = Math.floor(now / windowMs);
  const key = `ratelimit:${action}:${userId}:${windowIndex}`;

  const count = await redis.incrBy(key, 1);
  if (count === 1) {
    await redis.expire(key, rule.windowSeconds);
  }

  if (count <= rule.limit) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const windowEnd = (windowIndex + 1) * windowMs;
  return {
    allowed: false,
    retryAfterSeconds: Math.ceil((windowEnd - now) / 1000),
  };
};
