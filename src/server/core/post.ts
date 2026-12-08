import { reddit } from '@devvit/web/server';

export const POST_TITLE = 'Real or fake? Guess which subreddits exist';

export type CreatedPost = {
  id: string;
  /** Path relative to https://www.reddit.com */
  permalink: string;
};

export const createPost = async (): Promise<CreatedPost> => {
  const post = await reddit.submitCustomPost({ title: POST_TITLE });
  return { id: post.id, permalink: post.permalink };
};
