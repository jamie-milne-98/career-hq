import { Hono } from 'hono';
import type { AppDeps, AppEnv } from './env';
import { apiRoutes } from './routes/api';
import { ingestRoutes } from './routes/ingest';
import { mcpRoutes } from './routes/mcp';

export function createApp(deps: AppDeps) {
  const app = new Hono<AppEnv>();
  app.use('*', async (c, next) => {
    await next();
    // Copy so the headers are mutable whatever produced the response.
    c.res = new Response(c.res.body, c.res);
    c.res.headers.set('Cache-Control', 'private, no-store');
    c.res.headers.set('X-Robots-Tag', 'noindex');
    c.res.headers.set('X-Frame-Options', 'DENY');
  });
  app.get('/health', (c) => c.json({ ok: true }));
  app.route('/api', apiRoutes(deps));
  app.route('/ingest', ingestRoutes(deps));
  app.route('/mcp', mcpRoutes(deps));
  return app;
}
