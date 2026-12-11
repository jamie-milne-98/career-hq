import { Hono } from 'hono';
import type { AppDeps, Env } from './env';

export function createApp(_deps: AppDeps) {
  const app = new Hono<{ Bindings: Env }>();
  app.get('/health', (c) => c.json({ ok: true }));
  return app;
}
