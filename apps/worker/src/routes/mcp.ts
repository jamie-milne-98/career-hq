import { createMcpHandler } from 'agents/mcp/server';
import { Hono } from 'hono';
import { requireScope } from '../auth/access';
import type { AppDeps, AppEnv } from '../env';
import { createCareerServer } from '../mcp/server';

export function mcpRoutes(deps: AppDeps) {
  const mcp = new Hono<AppEnv>();
  mcp.all('/', requireScope('mcp', deps), (c) =>
    createMcpHandler(() => createCareerServer(c.env.DB, deps.now))(c.req.raw, c.env, c.executionCtx as unknown as ExecutionContext),
  );
  return mcp;
}
