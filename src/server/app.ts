import { Hono } from 'hono';
import { api } from './routes/api';
import { debugProbe } from './routes/debugProbe';
import { menu } from './routes/menu';
import { triggers } from './routes/triggers';

export const createApp = () => {
  const app = new Hono();
  const internal = new Hono();

  internal.route('/menu', menu);
  internal.route('/triggers', triggers);

  app.route('/api/debug-probe', debugProbe);
  app.route('/api', api);
  app.route('/internal', internal);

  return app;
};
