import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { EntryInput, JobRowInput } from '@career/shared';
import { requireScope, sourceOf } from '../auth/access';
import { insertEntries } from '../db/entries';
import { upsertJobs } from '../db/jobs';
import { recordSyncRun } from '../db/syncRuns';
import type { AppDeps, AppEnv } from '../env';
import { invalid } from './validate';

const LIMITS = { entries: 100, rows: 500 } as const;
const EntriesBody = z.object({ entries: z.array(EntryInput).min(1).max(LIMITS.entries) });
const JobsBody = z.object({ rows: z.array(JobRowInput).min(1).max(LIMITS.rows) });

type Kind = 'ingest_entries' | 'ingest_jobs';

/**
 * Reads and validates an ingest body, recording a failed sync run when it is refused.
 * Returns the parsed data with the raw text, or a ready error response.
 */
async function readBatch<S extends z.ZodType>(
  c: Context<AppEnv>,
  deps: AppDeps,
  kind: Kind,
  key: keyof typeof LIMITS,
  schema: S,
): Promise<{ ok: true; data: z.infer<S>; raw: string } | { ok: false; res: Response }> {
  const source = sourceOf(c.get('principal'));
  const raw = await c.req.text();
  const fail = async (error: string, res: Response) => {
    await recordSyncRun(c.env.DB, { source, kind, ok: false, rows: 0, error, raw }, deps.now());
    return { ok: false as const, res };
  };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail('invalid', c.json({ error: 'invalid', issues: [{ message: 'body must be JSON' }] }, 400));
  }
  const items = (json as Record<string, unknown> | null)?.[key];
  if (Array.isArray(items) && items.length > LIMITS[key]) return fail('too_many', c.json({ error: 'too_many' }, 413));
  const parsed = schema.safeParse(json);
  if (!parsed.success) return fail('invalid', invalid(c, parsed.error));
  return { ok: true, data: parsed.data, raw };
}

export function ingestRoutes(deps: AppDeps) {
  const ingest = new Hono<AppEnv>();
  ingest.use('*', requireScope('ingest', deps));

  ingest.post('/entries', async (c) => {
    const body = await readBatch(c, deps, 'ingest_entries', 'entries', EntriesBody);
    if (!body.ok) return body.res;
    const source = sourceOf(c.get('principal'));
    const res = await insertEntries(c.env.DB, body.data.entries, source, deps.now());
    await recordSyncRun(c.env.DB, { source, kind: 'ingest_entries', ok: true, rows: res.created, raw: body.raw }, deps.now());
    return c.json(res);
  });

  ingest.post('/jobs', async (c) => {
    const body = await readBatch(c, deps, 'ingest_jobs', 'rows', JobsBody);
    if (!body.ok) return body.res;
    const source = sourceOf(c.get('principal'));
    const res = await upsertJobs(c.env.DB, body.data.rows, source, deps.now());
    await recordSyncRun(c.env.DB, { source, kind: 'ingest_jobs', ok: true, rows: body.data.rows.length, raw: body.raw }, deps.now());
    return c.json(res);
  });

  return ingest;
}
