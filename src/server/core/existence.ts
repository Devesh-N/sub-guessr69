import { reddit, type SubredditInfo } from '@devvit/web/server';
import type { SubredditReveal } from '../../shared/api';
import { markdownToPlainText } from './plainText';

export const MAX_DESCRIPTION_LENGTH = 300;

// Reddit names: 3-21 chars, letters/digits/underscores, no leading underscore.
const SUBREDDIT_NAME = /^[A-Za-z0-9][A-Za-z0-9_]{2,20}$/;

// Message thrown by @devvit/reddit when a subreddit does not exist.
const NOT_FOUND_MESSAGE = 'subreddit info not found';

export type ExistenceResult = {
  exists: boolean;
  /** Null when the subreddit is missing, NSFW or quarantined. */
  reveal: SubredditReveal | null;
};

export class InvalidSubredditNameError extends Error {
  override name = 'InvalidSubredditNameError';

  constructor() {
    super('Invalid subreddit name');
  }
}

/** Reddit could not answer. The caller must not treat this as "missing". */
export class RedditUnavailableError extends Error {
  override name = 'RedditUnavailableError';

  constructor(cause: unknown) {
    super('Reddit is unavailable', { cause });
  }
}

const truncate = (text: string, max: number): string => {
  const chars = Array.from(text);
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : text;
};

/**
 * Banned subreddits come back as an info object with no fields at all
 * (seen on real Reddit during the playtest).
 */
const isBanned = (info: SubredditInfo): boolean =>
  info.name === undefined &&
  info.type === undefined &&
  info.title === undefined &&
  info.description === undefined &&
  info.subscribersCount === undefined;

const isNotFound = (error: unknown): boolean =>
  error instanceof Error && error.message === NOT_FOUND_MESSAGE;

/** Returns null when the subreddit does not exist. */
const fetchSubredditInfo = async (name: string) => {
  try {
    return await reddit.getSubredditInfoByName(name);
  } catch (error) {
    if (isNotFound(error)) {
      return null;
    }
    throw new RedditUnavailableError(error);
  }
};

export const checkSubredditExists = async (
  name: string
): Promise<ExistenceResult> => {
  if (!SUBREDDIT_NAME.test(name)) {
    throw new InvalidSubredditNameError();
  }

  const info = await fetchSubredditInfo(name);
  if (!info) {
    return { exists: false, reveal: null };
  }

  if (isBanned(info)) {
    return {
      exists: true,
      reveal: { name, description: '', subscribers: 0, banned: true },
    };
  }

  if (info.isNsfw || info.isQuarantined) {
    return { exists: true, reveal: null };
  }

  const description =
    markdownToPlainText(info.description?.markdown ?? '') ||
    markdownToPlainText(info.title ?? '');

  return {
    exists: true,
    reveal: {
      name: info.name ?? name,
      description: truncate(description, MAX_DESCRIPTION_LENGTH),
      subscribers: info.subscribersCount ?? 0,
    },
  };
};
