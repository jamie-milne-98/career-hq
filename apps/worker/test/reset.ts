import { env } from 'cloudflare:test';
import { beforeEach } from 'vitest';

const TABLES = ['job_events', 'jobs', 'entries', 'projects', 'milestones', 'weekly_targets', 'reviews', 'sync_runs'];
// Storage is isolated per test file, not per test: start every test from empty tables.
beforeEach(async () => {
  await env.DB.batch(TABLES.map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
});
