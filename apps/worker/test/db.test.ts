import { env } from 'cloudflare:test';
import { it, expect } from 'vitest';
import { insertEntry } from '../src/db/entries';
import { upsertJobs, setJobStatus } from '../src/db/jobs';
import { addReview } from '../src/db/reviews';
import { recordSyncRun } from '../src/db/syncRuns';

const now = new Date('2026-12-14T09:00:00Z');
const count = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;
const row = { jobId: '4495564073', company: 'Acme Capital', role: 'Quant Researcher', status: 'should_apply' as const };

it('ignores a duplicate idempotency key', async () => {
  const e = { kind: 'networking' as const, text: 'Messaged a PM', idempotencyKey: 'key-00000001' };
  expect((await insertEntry(env.DB, e, 'app', now)).created).toBe(true);
  expect((await insertEntry(env.DB, e, 'app', now)).created).toBe(false);
  expect(await count('SELECT COUNT(*) AS n FROM entries')).toBe(1);
});

it('refuses a Life kind at the database', async () => {
  await expect(env.DB.prepare(
    "INSERT INTO entries (id, ts, day, kind, source, created_at) VALUES ('x', '2026-12-14T09:00:00Z', '2026-12-14', 'sleep', 'app', '2026-12-14T09:00:00Z')",
  ).run()).rejects.toThrow();
});

it('stores the London day of an entry', async () => {
  await insertEntry(env.DB, { kind: 'note', ts: '2027-06-01T23:30:00Z' }, 'app', now);
  expect((await env.DB.prepare('SELECT day FROM entries').first<{ day: string }>())!.day).toBe('2027-06-02');
});

it('inserts history without events', async () => {
  await upsertJobs(env.DB, [{ ...row, status: 'applied' }], 'job-scan', now);
  expect(await count('SELECT COUNT(*) AS n FROM job_events')).toBe(0);
  expect(await count('SELECT COUNT(*) AS n FROM jobs WHERE applied_at IS NULL AND follow_up_on IS NULL')).toBe(1);
});

it('never moves a job backwards on upsert', async () => {
  await upsertJobs(env.DB, [row], 'job-scan', now);
  await setJobStatus(env.DB, row.jobId, { status: 'applied' }, 'app', now);
  expect((await upsertJobs(env.DB, [row], 'job-scan', now)).heldBack).toBe(1);
  expect((await env.DB.prepare('SELECT status FROM jobs').first<{ status: string }>())!.status).toBe('applied');
  expect(await count('SELECT COUNT(*) AS n FROM job_events')).toBe(1);
});

it('logs one event per real change and sets the follow-up', async () => {
  await upsertJobs(env.DB, [row], 'job-scan', now);
  expect((await upsertJobs(env.DB, [row], 'job-scan', now)).statusChanges).toBe(0);
  expect((await setJobStatus(env.DB, row.jobId, { status: 'applied' }, 'app', now)).changed).toBe(true);
  expect((await setJobStatus(env.DB, row.jobId, { status: 'applied' }, 'app', now)).changed).toBe(false);
  expect(await count("SELECT COUNT(*) AS n FROM job_events WHERE to_status = 'applied'")).toBe(1);
  expect((await env.DB.prepare('SELECT follow_up_on AS f FROM jobs').first<{ f: string }>())!.f).toBe('2026-12-21');
});

it('replaces a review for the same day and kind', async () => {
  await addReview(env.DB, { day: '2026-12-20', kind: 'weekly', fields: { wins: ['One'] } }, 'app', now);
  await addReview(env.DB, { day: '2026-12-20', kind: 'weekly', fields: { wins: ['Two'] } }, 'claude', now);
  expect(await count('SELECT COUNT(*) AS n FROM reviews')).toBe(1);
  const f = (await env.DB.prepare('SELECT fields FROM reviews').first<{ fields: string }>())!.fields;
  expect(JSON.parse(f).wins).toEqual(['Two']);
});

it('clears raw payloads older than 30 days', async () => {
  await recordSyncRun(env.DB, { source: 'job-scan', kind: 'ingest_jobs', ok: true, rows: 1, raw: 'old' }, new Date('2026-11-13T09:00:00Z'));
  await recordSyncRun(env.DB, { source: 'job-scan', kind: 'ingest_jobs', ok: true, rows: 1, raw: 'new' }, now);
  const rows = (await env.DB.prepare('SELECT raw FROM sync_runs ORDER BY at').all<{ raw: string | null }>()).results;
  expect(rows.map((r) => r.raw)).toEqual([null, 'new']);
});
