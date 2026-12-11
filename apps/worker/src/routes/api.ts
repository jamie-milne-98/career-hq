import { Hono } from 'hono';
import { z } from 'zod';
import { Day, EntryInput, JobStatus, JobStatusChange, londonDay, ReviewInput, weekStart } from '@career/shared';
import { requireScope, sourceOf } from '../auth/access';
import { insertEntry } from '../db/entries';
import { listJobs, setJobStatus } from '../db/jobs';
import { listProjects } from '../db/projects';
import { addReview } from '../db/reviews';
import { search } from '../db/search';
import { getToday } from '../db/today';
import { getWeek } from '../db/week';
import type { AppDeps, AppEnv } from '../env';
import { invalid, parseJson } from './validate';

const TodayQuery = z.object({ day: Day.optional() });
const WeekQuery = z.object({ start: Day.optional() });
const SearchQuery = z.object({ q: z.string().min(1).max(200), from: Day.optional(), to: Day.optional() });
const JobsQuery = z.object({ status: JobStatus.optional() });

export function apiRoutes(deps: AppDeps) {
  const api = new Hono<AppEnv>();
  api.use('*', requireScope('app', deps));

  api.get('/whoami', (c) => {
    const p = c.get('principal');
    return c.json({ email: p.kind === 'human' ? p.email : null });
  });

  api.get('/today', async (c) => {
    const q = TodayQuery.safeParse(c.req.query());
    if (!q.success) return invalid(c, q.error);
    return c.json(await getToday(c.env.DB, q.data.day ?? londonDay(deps.now())));
  });

  api.get('/week', async (c) => {
    const q = WeekQuery.safeParse(c.req.query());
    if (!q.success) return invalid(c, q.error);
    return c.json(await getWeek(c.env.DB, weekStart(q.data.start ?? londonDay(deps.now()))));
  });

  api.get('/search', async (c) => {
    const q = SearchQuery.safeParse(c.req.query());
    if (!q.success) return invalid(c, q.error);
    return c.json(await search(c.env.DB, q.data.q, q.data.from, q.data.to));
  });

  api.post('/entries', async (c) => {
    const body = await parseJson(c, EntryInput);
    if (!body.ok) return body.res;
    const res = await insertEntry(c.env.DB, body.data, sourceOf(c.get('principal')), deps.now());
    return c.json(res, 201);
  });

  api.get('/jobs', async (c) => {
    const q = JobsQuery.safeParse(c.req.query());
    if (!q.success) return invalid(c, q.error);
    return c.json(await listJobs(c.env.DB, q.data.status));
  });

  api.post('/jobs/:id/status', async (c) => {
    const body = await parseJson(c, JobStatusChange);
    if (!body.ok) return body.res;
    const res = await setJobStatus(c.env.DB, c.req.param('id'), body.data, sourceOf(c.get('principal')), deps.now());
    if (!res.found) return c.json({ error: 'not_found' }, 404);
    return c.json({ changed: res.changed });
  });

  api.get('/projects', async (c) => c.json(await listProjects(c.env.DB)));

  api.post('/reviews', async (c) => {
    const body = await parseJson(c, ReviewInput);
    if (!body.ok) return body.res;
    return c.json(await addReview(c.env.DB, body.data, sourceOf(c.get('principal')), deps.now()));
  });

  return api;
}
