import { Hono } from 'hono';
import { it, expect, vi, beforeAll } from 'vitest';
import { requireScope } from '../src/auth/access';
import { makeAccessKeys, prodEnv } from './helpers';

let keys: Awaited<ReturnType<typeof makeAccessKeys>>;
let app: Hono<any>;
beforeAll(async () => {
  keys = await makeAccessKeys();
  const deps = { getAccessKey: () => keys.getKey, now: () => new Date() };
  app = new Hono()
    .get('/a', requireScope('app', deps), (c) => c.json(c.get('principal')))
    .post('/i', requireScope('ingest', deps), (c) => c.json(c.get('principal')))
    .post('/mcp', requireScope('mcp', deps), (c) => c.json(c.get('principal')));
});
const jwt = (t: string) => ({ headers: { 'Cf-Access-Jwt-Assertion': t } });
const sha256hex = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
const bearer = (t: string) => ({ method: 'POST', headers: { Authorization: `Bearer ${t}` } });

it("accepts Jamie's token for the app", async () => {
  const res = await app.request('/a', jwt(await keys.sign({ email: 'Jamie@Example.com' })), prodEnv());
  expect(res.status).toBe(200);
  expect(((await res.json()) as { kind: string }).kind).toBe('human');
});

it('refuses another email', async () => {
  const res = await app.request('/a', jwt(await keys.sign({ email: 'someone@example.com' })), prodEnv());
  expect(res.status).toBe(403);
  expect(await res.json()).toEqual({ error: 'forbidden' });
});

it('refuses a wrong audience', async () => {
  const t = await keys.sign({ email: 'jamie@example.com' }, { aud: 'other' });
  const res = await app.request('/a', jwt(t), prodEnv());
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({ error: 'unauthorised' });
});

it('refuses an expired token', async () => {
  const t = await keys.sign({ email: 'jamie@example.com' }, { expiresIn: '-1m' });
  expect((await app.request('/a', jwt(t), prodEnv())).status).toBe(401);
});

it('maps a service token to its scopes', async () => {
  const t = await keys.sign({ common_name: 'claude-id.access', sub: '' });
  expect((await app.request('/mcp', { method: 'POST', ...jwt(t) }, prodEnv())).status).toBe(200);
  expect((await app.request('/i', { method: 'POST', ...jwt(t) }, prodEnv())).status).toBe(403);
});

it('refuses an unknown service token', async () => {
  const t = await keys.sign({ common_name: 'stranger.access', sub: '' });
  expect((await app.request('/mcp', { method: 'POST', ...jwt(t) }, prodEnv())).status).toBe(403);
});

it('refuses the dev header in production', async () => {
  const res = await app.request('/a', { headers: { 'X-Dev-Principal': 'human' } }, prodEnv());
  expect(res.status).toBe(401);
});

it('accepts the dev header in development', async () => {
  const res = await app.request(
    '/i',
    { method: 'POST', headers: { 'X-Dev-Principal': 'job-scan' } },
    prodEnv({ ENVIRONMENT: 'development' }),
  );
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ kind: 'service', label: 'job-scan', scopes: ['ingest'] });
});

it('fails closed when unconfigured', async () => {
  const t = await keys.sign({ email: 'jamie@example.com' });
  const res = await app.request('/a', jwt(t), prodEnv({ ALLOWED_EMAIL: '' }));
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ error: 'not_configured' });
});

it('accepts the MCP bearer fallback only when configured and only for /mcp', async () => {
  const token = 'a-long-random-test-token-0123456789';
  expect((await app.request('/mcp', bearer(token), prodEnv())).status).toBe(401);
  const configured = prodEnv({ MCP_BEARER_SHA256: await sha256hex(token) });
  expect((await app.request('/mcp', bearer(token), configured)).status).toBe(200);
  expect((await app.request('/mcp', bearer('wrong-token'), configured)).status).toBe(401);
  expect((await app.request('/i', bearer(token), configured)).status).toBe(401);
});

it('never logs a token', async () => {
  const spies = (['log', 'warn', 'error'] as const).map((m) => vi.spyOn(console, m));
  const t = await keys.sign({ email: 'jamie@example.com' }, { aud: 'other' });
  await app.request('/a', jwt(t), prodEnv());
  expect(spies.flatMap((s) => s.mock.calls).flat().join(' ')).not.toContain(t.slice(0, 40));
});
