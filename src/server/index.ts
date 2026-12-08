import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import { createApp } from './app';

serve({
  fetch: createApp().fetch,
  createServer,
  port: getServerPort(),
});
