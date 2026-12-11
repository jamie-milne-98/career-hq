import { env, SELF } from 'cloudflare:test';
import { it, expect } from 'vitest';
import { createApp } from '../src/app';
import { upsertJobs, setJobStatus } from '../src/db/jobs';
import { asJamie, makeAccessKeys, prodEnv } from './helpers';

type Json = any;
const get = async (path: string): Promise<Json> => (await asJamie(path)).json();

async function seedMilestones(rows: [string, string][]) {
  await env.DB.batch(
    rows.map(([date, label]) =>
      env.DB.prepare('INSERT INTO milestones (id, date, label, criteria) VALUES (?, ?, ?, ?)').bind(crypto.randomUUID(), date, label, ''),
    ),
  );
}

async function applyJob(jobId: string, company: string, role: string, at: string) {
  await upsertJobs(env.DB, [{ jobId, company, role, status: 'should_apply' }], 'job-scan', new Date('2026-12-01T09:00:00Z'));
  await setJobStatus(env.DB, jobId, { status: 'applied', at }, 'app', new Date(at));
}

it('returns empty states with no data', async () => {
  const t = await get('/api/today?day=2026-12-14');
  expect(t.top3).toEqual([]);
  expect(t.pipeline).toEqual({ new: 0, shouldApply: 0, applied: 0, interview: 0, offer: 0 });
  expect(t.cadence.map((c: Json) => [c.metric, c.target, c.actual])).toEqual([
    ['applications', null, 0], ['networking', null, 0], ['recruiter', null, 0], ['interview_practice', null, 0]]);
  expect(t.followUpsDue).toEqual([]);
  expect(t.currentProject).toBeNull();
  expect(t.nextCheckpoint).toBeNull();
  expect(t.entries).toEqual([]);
});

it('picks the next checkpoint', async () => {
  await seedMilestones([['2027-01-03', 'Phase 0 complete'], ['2027-01-31', 'Project 1 shipped']]);
  const t = await get('/api/today?day=2026-12-14');
  expect(t.nextCheckpoint).toMatchObject({ date: '2027-01-03', label: 'Phase 0 complete', daysLeft: 20 });
});

it("counts this week's applications from job events", async () => {
  await applyJob('a', 'Acme', 'Analyst', '2026-12-11T10:00:00Z');
  await applyJob('b', 'Birch', 'Analyst', '2026-12-14T10:00:00Z');
  await applyJob('c', 'Cedar', 'Analyst', '2026-12-15T10:00:00Z');
  const t = await get('/api/today?day=2026-12-16');
  expect(t.cadence[0]).toEqual({ metric: 'applications', target: null, actual: 2 });
});

it('counts a Monday 00:30 BST application in the new week', async () => {
  await upsertJobs(env.DB, [{ jobId: 'j1', company: 'Acme', role: 'Quant Analyst', status: 'should_apply' }], 'job-scan', new Date('2027-06-20T09:00:00Z'));
  await setJobStatus(env.DB, 'j1', { status: 'applied', at: '2027-06-27T23:30:00Z' }, 'app', new Date('2027-06-27T23:30:00Z'));
  expect((await get('/api/week?start=2027-06-28')).cadence[0].actual).toBe(1);
  expect((await get('/api/week?start=2027-06-21')).cadence[0].actual).toBe(0);
});

it('builds the top 3 in order', async () => {
  await applyJob('a', 'Acme', 'Quant Analyst', '2026-12-14T10:00:00Z');
  await applyJob('b', 'Birch', 'Data Scientist', '2026-12-15T10:00:00Z');
  await upsertJobs(
    env.DB,
    ['s1', 's2', 's3', 's4'].map((jobId) => ({ jobId, company: 'Co', role: 'Role', status: 'should_apply' as const })),
    'job-scan',
    new Date('2026-12-20T09:00:00Z'),
  );
  await env.DB.prepare("INSERT INTO projects (id, name, position, weeks, stage) VALUES ('p1', 'Volatility forecasting', 1, '3–6', 'active')").run();
  const t = await get('/api/today?day=2026-12-28');
  expect(t.top3).toEqual([
    'Follow up with Acme about Quant Analyst',
    'Follow up with Birch about Data Scientist',
    'Review 4 jobs marked Should Apply',
  ]);
  expect(t.currentProject).toMatchObject({ name: 'Volatility forecasting', stage: 'active' });
});

it('ignores history', async () => {
  await upsertJobs(
    env.DB,
    ['h1', 'h2', 'h3'].map((jobId) => ({ jobId, company: 'Old Co', role: 'Role', status: 'applied' as const })),
    'job-scan',
    new Date('2026-12-14T09:00:00Z'),
  );
  const t = await get('/api/today?day=2026-12-28');
  expect(t.cadence[0].actual).toBe(0);
  expect(t.followUpsDue).toEqual([]);
  expect(t.pipeline.applied).toBe(3);
});

it('rejects a Life entry', async () => {
  const res = await asJamie('/api/entries', { method: 'POST', body: JSON.stringify({ kind: 'sleep', value: 7 }) });
  expect(res.status).toBe(400);
  expect(((await res.json()) as Json).error).toBe('invalid');
});

it("logs an entry and shows it in today's entries", async () => {
  const res = await asJamie('/api/entries', {
    method: 'POST',
    body: JSON.stringify({ kind: 'networking', text: 'Messaged a recruiter', ts: '2026-12-14T23:30:00Z', idempotencyKey: 'entry-0000001' }),
  });
  expect(res.status).toBe(201);
  expect(((await res.json()) as Json).created).toBe(true);
  const t = await get('/api/today?day=2026-12-14');
  expect(t.entries.map((e: Json) => e.text)).toEqual(['Messaged a recruiter']);
  expect(t.cadence[1].actual).toBe(1);
  expect((await get('/api/search?q=RECRUIT')).entries).toHaveLength(1);
});

it('moves a job and 404s an unknown one', async () => {
  await upsertJobs(env.DB, [{ jobId: 'j9', company: 'Acme', role: 'Quant', status: 'should_apply' }], 'job-scan', new Date());
  const ok = await asJamie('/api/jobs/j9/status', { method: 'POST', body: JSON.stringify({ status: 'applied' }) });
  expect(await ok.json()).toEqual({ changed: true });
  const missing = await asJamie('/api/jobs/nope/status', { method: 'POST', body: JSON.stringify({ status: 'applied' }) });
  expect(missing.status).toBe(404);
  expect(((await (await asJamie('/api/jobs?status=applied')).json()) as Json[])[0].jobId).toBe('j9');
});

it('refuses /api without Access in production', async () => {
  const keys = await makeAccessKeys();
  const app = createApp({ getAccessKey: () => keys.getKey, now: () => new Date() });
  const e = prodEnv();
  const dev = await app.request('/api/today', { headers: { 'X-Dev-Principal': 'human' } }, e);
  expect(dev.status).toBe(401);
  const t = await keys.sign({ common_name: 'claude-id.access', sub: '' });
  const claude = await app.request('/api/today', { headers: { 'Cf-Access-Jwt-Assertion': t } }, e);
  expect(claude.status).toBe(403);
});

it('refuses a write that is not sent as JSON', async () => {
  const res = await SELF.fetch('https://career.test/api/entries', {
    method: 'POST',
    headers: { 'X-Dev-Principal': 'human', 'content-type': 'text/plain' },
    body: JSON.stringify({ kind: 'note', text: 'cross-site' }),
  });
  expect(res.status).toBe(400);
  expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM entries').first<{ n: number }>()).toEqual({ n: 0 });
});
