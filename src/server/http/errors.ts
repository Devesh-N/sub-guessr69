import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { ApiError, ApiErrorCode } from '../../shared/api';
import { RedditUnavailableError } from '../core/existence';
import { GameError } from '../core/game';

export const apiError = (
  c: Context,
  status: ContentfulStatusCode,
  code: ApiErrorCode,
  message: string
) => c.json<ApiError>({ status: 'error', code, message }, status);

/** Maps any thrown error to a safe API response. Unknown errors are logged, never echoed. */
export const handleApiError = (error: unknown, c: Context) => {
  if (error instanceof GameError) {
    return error.code === 'not_found'
      ? apiError(c, 404, 'not_found', 'No game in progress')
      : apiError(c, 409, 'conflict', 'That question is no longer current');
  }
  if (error instanceof RedditUnavailableError) {
    return apiError(c, 503, 'unavailable', 'Reddit is unavailable, try again');
  }
  console.error('Unhandled API error', error);
  return apiError(c, 500, 'internal', 'Something went wrong');
};
