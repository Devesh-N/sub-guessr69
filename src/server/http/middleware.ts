import { createMiddleware } from 'hono/factory';
import { context } from '@devvit/web/server';
import { checkRateLimit, type RateLimitRule } from '../core/ratelimit';
import { apiError } from './errors';

export type ApiEnv = {
  Variables: { userId: string; postId: string };
};

export const noStore = createMiddleware(async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store');
});

/** Requires a logged-in user viewing a post; exposes both ids to handlers. */
export const requireUser = createMiddleware<ApiEnv>(async (c, next) => {
  const { userId, postId } = context;
  if (!userId) {
    return apiError(c, 401, 'unauthorized', 'Log in to play');
  }
  if (!postId) {
    return apiError(c, 400, 'bad_request', 'Open the game from a post');
  }
  c.set('userId', userId);
  c.set('postId', postId);
  await next();
});

export const rateLimit = (action: string, rule: RateLimitRule) =>
  createMiddleware<ApiEnv>(async (c, next) => {
    const result = await checkRateLimit(action, c.get('userId'), rule);
    if (!result.allowed) {
      c.header('Retry-After', String(result.retryAfterSeconds));
      return apiError(c, 429, 'rate_limited', 'Slow down a little');
    }
    await next();
  });
