import { redis } from '@devvit/web/server';

// Redis is scoped to one installation, so this key means "this subreddit".
const INSTALL_POST_KEY = 'install-post:created';

/** True only for the first caller, so the install post is made once. */
export const claimInstallPost = async (): Promise<boolean> =>
  Boolean(await redis.set(INSTALL_POST_KEY, '1', { nx: true }));

/** Lets a later install try again after a failed post. */
export const releaseInstallPost = async (): Promise<void> => {
  await redis.del(INSTALL_POST_KEY);
};
