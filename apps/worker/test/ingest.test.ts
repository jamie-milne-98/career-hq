import { env, SELF } from 'cloudflare:test';
import { it, expect } from 'vitest';
import { asJamie, count } from './helpers';

const ingest = (path: string, body: unknown) => SELF.fetch(`https://career.test${path}`, {
  method: 'POST', headers: { 'X-Dev-Principal': 'job-scan', 'content-type': 'application/json' }, body: JSON.stringify(body) });

it('does not double-count a replayed batch', async () => {
  const body = { entries: [{ kind: 'networking', text: 'Coffee chat', idempotencyKey: 'push-00000001' }] };
  expect(await (await ingest('/ingest/entries', body)).json()).toEqual({ created: 1, duplicates: 0 });
  expect(await (await ingest('/ingest/entries', body)).json()).toEqual({ created: 0, duplicates: 1 });
});

it("keeps the phone's Applied when Job Scan replays Should Apply", async () => {
  const row = { jobId: 'j-1', company: 'Acme Capital', role: 'Quant Researcher', status: 'should_apply' };
  await ingest('/ingest/jobs', { rows: [row] });
  await asJamie('/api/jobs/j-1/status', { method: 'POST', body: JSON.stringify({ status: 'applied' }) });
  expect(((await (await ingest('/ingest/jobs', { rows: [row] })).json()) as { heldBack: number }).heldBack).toBe(1);
  expect((await env.DB.prepare("SELECT status FROM jobs WHERE job_id = 'j-1'").first<{ status: string }>())!.status).toBe('applied');
});

it("tags writes with the token's label", async () => {
  await ingest('/ingest/entries', { entries: [{ kind: 'note', text: 'From the scan' }] });
  expect((await env.DB.prepare('SELECT source FROM entries').first<{ source: string }>())!.source).toBe('job-scan');
});

it('refuses a Life kind', async () => {
  const res = await ingest('/ingest/entries', { entries: [{ kind: 'gym', value: 60 }] });
  expect(res.status).toBe(400);
  expect(await count('SELECT COUNT(*) AS n FROM entries')).toBe(0);
});

it('refuses 101 entries', async () => {
  const entries = Array.from({ length: 101 }, (_, i) => ({ kind: 'note', text: `n${i}` }));
  const res = await ingest('/ingest/entries', { entries });
  expect(res.status).toBe(413);
  expect(await res.json()).toEqual({ error: 'too_many' });
});

it('records a sync run with its raw body', async () => {
  const body = { rows: [{ jobId: 'j-2', company: 'Birch', role: 'Analyst', status: 'new' }] };
  await ingest('/ingest/jobs', body);
  const run = await env.DB.prepare('SELECT source, kind, ok, rows, raw FROM sync_runs').first<Record<string, unknown>>();
  expect(run).toEqual({ source: 'job-scan', kind: 'ingest_jobs', ok: 1, rows: 1, raw: JSON.stringify(body) });
});

it('refuses the app principal on ingest', async () => {
  const res = await asJamie('/ingest/jobs', { method: 'POST', body: JSON.stringify({ rows: [] }) });
  expect(res.status).toBe(403);
});
