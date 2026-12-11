import { env } from 'cloudflare:test';
import { it, expect } from 'vitest';
import plan from '../../../seed/plan.json';
import { buildSeedSql, type Plan } from '@career/scripts/seed';
import { count } from './helpers';

const apply = () => env.DB.batch(buildSeedSql(plan as Plan).map((s) => env.DB.prepare(s)));
const targetFor = async (week: string, metric: string) =>
  (await env.DB.prepare('SELECT target FROM weekly_targets WHERE week_start = ? AND metric = ?').bind(week, metric).first<{ target: number }>())?.target ?? null;

it('is idempotent', async () => {
  await apply(); await apply();
  expect(await count('SELECT COUNT(*) AS n FROM projects')).toBe(6);
  expect(await count('SELECT COUNT(*) AS n FROM milestones')).toBe(6);
  expect(await count('SELECT COUNT(*) AS n FROM weekly_targets')).toBe(88);
});

it('runs targets from Mon 1 Feb to Mon 28 Jun 2027', async () => {
  await apply();
  expect(await targetFor('2027-01-25', 'applications')).toBeNull();
  expect(await targetFor('2027-02-01', 'applications')).toBe(5);
  expect(await targetFor('2027-06-28', 'interview_practice')).toBe(60);
  expect(await targetFor('2027-07-05', 'applications')).toBeNull();
});

it('escapes quotes in names', async () => {
  await env.DB.batch(buildSeedSql({
    projects: [{ name: "Jamie's project", position: 1, weeks: '1–2', stage: 'active' }],
    milestones: [], weeklyTargets: [],
  }).map((s) => env.DB.prepare(s)));
  expect((await env.DB.prepare('SELECT name FROM projects').first<{ name: string }>())!.name).toBe("Jamie's project");
});

it('makes Volatility forecasting current and 3 Jan the next checkpoint', async () => {
  await apply();
  const p = await env.DB.prepare("SELECT name FROM projects WHERE stage = 'active' ORDER BY position LIMIT 1").first<{ name: string }>();
  expect(p!.name).toBe('Volatility forecasting');
  const m = await env.DB.prepare("SELECT date FROM milestones WHERE date >= '2026-12-11' ORDER BY date LIMIT 1").first<{ date: string }>();
  expect(m!.date).toBe('2027-01-03');
});
