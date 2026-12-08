import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { claimInstallPost, releaseInstallPost } from '../core/installPost';
import { createPost } from '../core/post';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    if (!(await claimInstallPost())) {
      return c.json<TriggerResponse>(
        { status: 'success', message: 'Install post already created' },
        200
      );
    }

    let post;
    try {
      post = await createPost();
    } catch (error) {
      await releaseInstallPost();
      throw error;
    }
    const input = await c.req.json<OnAppInstallRequest>();

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `Post created in subreddit ${context.subredditName} with id ${post.id} (trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to create post',
      },
      400
    );
  }
});
