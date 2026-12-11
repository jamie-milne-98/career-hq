import {
  addDays,
  londonDay,
  STATUS_RANK,
  type JobRowInput,
  type JobStatus,
  type JobStatusChange,
  type JobView,
} from '@career/shared';

const FOLLOW_UP_DAYS = 7;

/** Statements that record a status change: the event row and the job's date side effects. */
function statusChangeStatements(
  db: D1Database,
  jobId: string,
  from: JobStatus | null,
  to: JobStatus,
  at: string,
  source: string,
  followUpOn?: string,
): D1PreparedStatement[] {
  const day = londonDay(at);
  const stmts = [
    db
      .prepare('INSERT INTO job_events (id, job_id, from_status, to_status, at, day, source) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(crypto.randomUUID(), jobId, from, to, at, day, source),
  ];
  if (to === 'applied') {
    stmts.push(
      db
        .prepare('UPDATE jobs SET applied_at = ?, follow_up_on = ? WHERE job_id = ?')
        .bind(at, followUpOn ?? addDays(day, FOLLOW_UP_DAYS), jobId),
    );
  } else if (to === 'interview') {
    stmts.push(db.prepare('UPDATE jobs SET interview_at = ? WHERE job_id = ?').bind(at, jobId));
  }
  return stmts;
}

/** Job Scan may move a job forward, or re-score it between the two rank-1 verdicts; never backwards. */
function upsertMovesStatus(current: JobStatus, incoming: JobStatus): boolean {
  const a = STATUS_RANK[current];
  const b = STATUS_RANK[incoming];
  return b > a || (a === 1 && b === 1 && current !== incoming);
}

export async function upsertJobs(
  db: D1Database,
  rows: JobRowInput[],
  source: string,
  now: Date,
): Promise<{ inserted: number; updated: number; statusChanges: number; heldBack: number }> {
  const result = { inserted: 0, updated: 0, statusChanges: 0, heldBack: 0 };
  if (rows.length === 0) return result;

  // Last row wins if a batch repeats a job id.
  const byId = new Map(rows.map((r) => [r.jobId, r]));
  const ids = [...byId.keys()];
  const current = new Map<string, JobStatus>();
  // D1 caps bound parameters per statement at 100.
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90);
    const res = await db
      .prepare(`SELECT job_id, status FROM jobs WHERE job_id IN (${chunk.map(() => '?').join(',')})`)
      .bind(...chunk)
      .all<{ job_id: string; status: JobStatus }>();
    for (const r of res.results) current.set(r.job_id, r.status);
  }

  const at = now.toISOString();
  const stmts: D1PreparedStatement[] = [];
  for (const r of byId.values()) {
    const fields = [
      r.company,
      r.role,
      r.location ?? null,
      r.score ?? null,
      r.verdict ?? null,
      r.screenVerdict ?? null,
      r.screenScore ?? null,
      r.screenAts ?? null,
      r.url ?? null,
      r.tailoredPdf ?? null,
      r.assessedOn ?? null,
    ];
    const was = current.get(r.jobId);
    if (was === undefined) {
      result.inserted++;
      stmts.push(
        db
          .prepare(
            `INSERT INTO jobs (job_id, company, role, location, score, verdict, screen_verdict, screen_score, screen_ats,
               url, tailored_pdf, assessed_on, status, source, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(r.jobId, ...fields, r.status, source, at, at),
      );
      continue;
    }
    result.updated++;
    const moves = upsertMovesStatus(was, r.status);
    if (!moves && r.status !== was) result.heldBack++;
    stmts.push(
      db
        .prepare(
          `UPDATE jobs SET company = ?, role = ?, location = ?, score = ?, verdict = ?, screen_verdict = ?, screen_score = ?,
             screen_ats = ?, url = ?, tailored_pdf = ?, assessed_on = ?, status = ?, source = ?, updated_at = ?
           WHERE job_id = ?`,
        )
        .bind(...fields, moves ? r.status : was, source, at, r.jobId),
    );
    if (moves) {
      result.statusChanges++;
      stmts.push(...statusChangeStatements(db, r.jobId, was, r.status, at, source));
    }
  }
  await db.batch(stmts);
  return result;
}

export async function setJobStatus(
  db: D1Database,
  jobId: string,
  change: JobStatusChange,
  source: string,
  now: Date,
): Promise<{ found: boolean; changed: boolean }> {
  const row = await db.prepare('SELECT status FROM jobs WHERE job_id = ?').bind(jobId).first<{ status: JobStatus }>();
  if (!row) return { found: false, changed: false };
  if (row.status === change.status) return { found: true, changed: false };
  const at = change.at ? new Date(change.at).toISOString() : now.toISOString();
  await db.batch([
    db
      .prepare('UPDATE jobs SET status = ?, channel = COALESCE(?, channel), source = ?, updated_at = ? WHERE job_id = ?')
      .bind(change.status, change.channel ?? null, source, now.toISOString(), jobId),
    ...statusChangeStatements(db, jobId, row.status, change.status, at, source, change.followUpOn),
  ]);
  return { found: true, changed: true };
}

type JobRow = {
  job_id: string;
  company: string;
  role: string;
  location: string | null;
  score: number | null;
  status: JobStatus;
  url: string | null;
  follow_up_on: string | null;
  applied_at: string | null;
  tailored_pdf: string | null;
};

export function toJobView(r: JobRow): JobView {
  const v: JobView = { jobId: r.job_id, company: r.company, role: r.role, status: r.status };
  if (r.location != null) v.location = r.location;
  if (r.score != null) v.score = r.score;
  if (r.url != null) v.url = r.url;
  if (r.follow_up_on != null) v.followUpOn = r.follow_up_on;
  if (r.applied_at != null) v.appliedAt = r.applied_at;
  if (r.tailored_pdf != null) v.tailoredPdf = r.tailored_pdf;
  return v;
}

export const JOB_VIEW_COLUMNS =
  'job_id, company, role, location, score, status, url, follow_up_on, applied_at, tailored_pdf';

export async function listJobs(db: D1Database, status?: JobStatus): Promise<JobView[]> {
  const sql = `SELECT ${JOB_VIEW_COLUMNS} FROM jobs ${status ? 'WHERE status = ?' : ''} ORDER BY updated_at DESC, job_id LIMIT 200`;
  const stmt = status ? db.prepare(sql).bind(status) : db.prepare(sql);
  return (await stmt.all<JobRow>()).results.map(toJobView);
}
