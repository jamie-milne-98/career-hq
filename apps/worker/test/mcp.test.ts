import { env, SELF } from 'cloudflare:test';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { it, expect, beforeEach, afterEach } from 'vitest';
import { upsertJobs } from '../src/db/jobs';
import { count } from './helpers';

// A workers.dev host, so the handler's default Host check accepts it as it will in production.
const MCP_URL = 'https://career-hq.example.workers.dev/mcp';
let client: Client;

beforeEach(async () => {
  client = new Client({ name: 'career-hq-test', version: '0.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(MCP_URL), {
    fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set('X-Dev-Principal', 'claude');
      headers.set('Host', new URL(MCP_URL).host);
      return SELF.fetch(input instanceof Request ? input : String(input), { ...init, headers });
    },
  });
  await client.connect(transport);
});
afterEach(async () => client.close());

const json = (r: unknown) => JSON.parse(((r as { content: { text: string }[] }).content[0]!).text);

it('lists the 8 tools', async () => {
  const names = (await client.listTools()).tools.map((t) => t.name).sort();
  expect(names).toEqual(['add_review', 'get_projects', 'get_today', 'get_week', 'log', 'search', 'set_job_status', 'upsert_jobs']);
});

it('refuses a Life kind', async () => {
  const r = (await client.callTool({ name: 'log', arguments: { kind: 'sleep', value: 7 } })
    .catch(() => ({ isError: true }))) as { isError?: boolean };
  expect(r.isError).toBe(true);
  expect(await count('SELECT COUNT(*) AS n FROM entries')).toBe(0);
});

it('tags writes as claude', async () => {
  const r = await client.callTool({ name: 'log', arguments: { kind: 'networking', text: 'Messaged a PM' } });
  expect(json(r).created).toBe(true);
  expect((await env.DB.prepare('SELECT source FROM entries').first<{ source: string }>())!.source).toBe('claude');
});

it('set_job_status logs one event', async () => {
  await upsertJobs(env.DB, [{ jobId: 'm1', company: 'Acme', role: 'Quant', status: 'should_apply' }], 'job-scan', new Date());
  const r = await client.callTool({ name: 'set_job_status', arguments: { job_id: 'm1', status: 'applied' } });
  expect(json(r)).toEqual({ found: true, changed: true });
  expect(await count('SELECT COUNT(*) AS n FROM job_events')).toBe(1);
});

it('get_today answers with the Today view', async () => {
  const r = await client.callTool({ name: 'get_today', arguments: { day: '2026-12-14' } });
  expect(json(r)).toMatchObject({ day: '2026-12-14', top3: [], nextCheckpoint: null });
});

it('refuses a caller without the mcp scope', async () => {
  const res = await SELF.fetch('https://career.test/mcp', {
    method: 'POST', headers: { 'X-Dev-Principal': 'job-scan', 'content-type': 'application/json' }, body: '{}' });
  expect(res.status).toBe(403);
});
