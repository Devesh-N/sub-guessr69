import { context, reddit } from '@devvit/web/server';

/**
 * True when the current user moderates the current subreddit.
 * Reddit errors propagate, so callers fail closed.
 */
export const isModerator = async (): Promise<boolean> => {
  const subredditName = context.subredditName;
  if (!subredditName) return false;

  const username = await reddit.getCurrentUsername();
  if (!username) return false;

  const mods = await reddit.getModerators({ subredditName, username }).all();
  const wanted = username.toLowerCase();
  return mods.some((mod) => mod.username.toLowerCase() === wanted);
};
