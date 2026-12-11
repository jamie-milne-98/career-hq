import { Hono } from 'hono';
import type { AppDeps, AppEnv } from './env';

export function createApp(_deps: AppDeps) {
  const app = new Hono<AppEnv>();
  app.use('*', async (c, next) => {
    await next();
    c.res.headers.set('Cache-Control', 'private, no-store');
    c.res.headers.set('X-Robots-Tag', 'noindex');
    c.res.headers.set('X-Frame-Options', 'DENY');
  });
  app.get('/health', (c) => c.json({ ok: true }));
  return app;
}
