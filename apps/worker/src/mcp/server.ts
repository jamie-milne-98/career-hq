import { McpServer, type CallToolResult } from '@modelcontextprotocol/server';
import { z } from 'zod';
import {
  Day,
  EntryInput,
  JobRowInput,
  JobStatus,
  JobStatusChange,
  londonDay,
  ReviewFields,
  ReviewKind,
  weekStart,
} from '@career/shared';
import { insertEntry } from '../db/entries';
import { setJobStatus, upsertJobs } from '../db/jobs';
import { listProjects } from '../db/projects';
import { addReview } from '../db/reviews';
import { search } from '../db/search';
import { getToday } from '../db/today';
import { getWeek } from '../db/week';

const SOURCE = 'claude';
const WORK_ONLY = 'Career HQ holds Work data only (job search, networking, projects, courses); it holds no Life data.';

const ok = (data: unknown): CallToolResult => ({ content: [{ type: 'text', text: JSON.stringify(data) }] });
const fail = (message: string): CallToolResult => ({ isError: true, content: [{ type: 'text', text: message }] });
const issues = (e: z.ZodError) => e.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ');

const LogInput = z.object({
  kind: EntryInput.shape.kind,
  value: EntryInput.shape.value,
  unit: EntryInput.shape.unit,
  text: EntryInput.shape.text,
  ts: EntryInput.shape.ts,
  idempotency_key: EntryInput.shape.idempotencyKey,
});

const SetStatusInput = z.object({
  job_id: z.string().min(1).max(64),
  status: JobStatus,
  at: JobStatusChange.shape.at,
  channel: JobStatusChange.shape.channel,
  follow_up_on: Day.optional(),
});

export function createCareerServer(db: D1Database, now: () => Date): McpServer {
  const server = new McpServer({ name: 'career-hq', version: '0.1.0' });
  const today = () => londonDay(now());

  server.registerTool(
    'get_today',
    {
      description: `Reads the Today view for a day (default today in London): top 3 actions, pipeline counts, follow-ups due, weekly cadence against targets, current project, next checkpoint and the day's entries. ${WORK_ONLY}`,
      inputSchema: z.object({ day: Day.optional() }),
    },
    async ({ day }) => ok(await getToday(db, day ?? today())),
  );

  server.registerTool(
    'get_week',
    {
      description: `Reads a week (Monday start; default this week): cadence against targets, applications sent, minutes logged and entry counts by kind. ${WORK_ONLY}`,
      inputSchema: z.object({ week_start: Day.optional() }),
    },
    async ({ week_start }) => ok(await getWeek(db, weekStart(week_start ?? today()))),
  );

  server.registerTool(
    'log',
    {
      description: `Writes one Work entry: networking, recruiter, interview_practice (minutes), project (minutes), course (minutes) or note. Pass idempotency_key to make retries safe. ${WORK_ONLY}`,
      inputSchema: LogInput,
    },
    async ({ idempotency_key, ...rest }) => {
      const parsed = EntryInput.safeParse({ ...rest, idempotencyKey: idempotency_key });
      if (!parsed.success) return fail(issues(parsed.error));
      return ok(await insertEntry(db, parsed.data, SOURCE, now()));
    },
  );

  server.registerTool(
    'upsert_jobs',
    {
      description: `Writes job rows (up to 500) by job id. New jobs are stored as history; an existing job's status only moves forward, so a stale status is held back. ${WORK_ONLY}`,
      inputSchema: z.object({ rows: z.array(JobRowInput).min(1).max(500) }),
    },
    async ({ rows }) => ok(await upsertJobs(db, rows, SOURCE, now())),
  );

  server.registerTool(
    'set_job_status',
    {
      description: `Writes a job's status (any direction, to fix mistakes) and logs the change. Applied sets a follow-up 7 days later unless follow_up_on is given. ${WORK_ONLY}`,
      inputSchema: SetStatusInput,
    },
    async ({ job_id, status, at, channel, follow_up_on }) => {
      const change = { status, at, channel, followUpOn: follow_up_on };
      return ok(await setJobStatus(db, job_id, change, SOURCE, now()));
    },
  );

  server.registerTool(
    'get_projects',
    {
      description: `Reads the portfolio projects in order, with their weeks, stage and repo. ${WORK_ONLY}`,
      inputSchema: z.object({}),
    },
    async () => ok(await listProjects(db)),
  );

  server.registerTool(
    'add_review',
    {
      description: `Writes a weekly or monthly review for a day (wins, blockers, next top 3, notes, summary), replacing any review of the same kind on that day. ${WORK_ONLY}`,
      inputSchema: z.object({ kind: ReviewKind, day: Day, fields: ReviewFields }),
    },
    async (input) => ok(await addReview(db, input, SOURCE, now())),
  );

  server.registerTool(
    'search',
    {
      description: `Reads entries and jobs matching a query (entry text and kind; job company and role), optionally limited to entry days from/to. ${WORK_ONLY}`,
      inputSchema: z.object({ query: z.string().min(1).max(200), from: Day.optional(), to: Day.optional() }),
    },
    async ({ query, from, to }) => ok(await search(db, query, from, to)),
  );

  return server;
}
