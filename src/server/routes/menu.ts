import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { isModerator } from '../core/moderator';
import { createPost } from '../core/post';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    if (!(await isModerator())) {
      return c.json<UiResponse>(
        { showToast: 'Only moderators can create posts' },
        403
      );
    }

    const post = await createPost();

    return c.json<UiResponse>(
      {
        navigateTo: `https://www.reddit.com${post.permalink}`,
      },
      200
    );
  } catch (error) {
    console.error('Error creating post', error);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});
