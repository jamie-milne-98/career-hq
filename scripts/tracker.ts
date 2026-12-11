import { parse } from 'csv-parse/sync';
import { JobRowInput, JobStatus, type JobStatus as JobStatusT } from '@career/shared';

const ALIASES: Record<string, JobStatusT> = { interviewing: 'interview' };

/** Maps a Job Scan tracker status to a Career HQ status, or null when it is not recognised. */
export function normaliseStatus(raw: string): JobStatusT | null {
  const key = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (key === '') return 'new';
  if (key in ALIASES) return ALIASES[key]!;
  const parsed = JobStatus.safeParse(key);
  return parsed.success ? parsed.data : null;
}

type TrackerRecord = Record<string, string | undefined>;

const text = (v: string | undefined) => (v && v.trim() !== '' ? v.trim() : undefined);
const num = (v: string | undefined) => (text(v) === undefined ? undefined : Number(v));
const fileName = (v: string | undefined) => text(v)?.split(/[\\/]/).pop();

export function parseTracker(csv: string): { rows: JobRowInput[]; skipped: { line: number; reason: string }[] } {
  const records = parse(csv, { columns: true, skip_empty_lines: true, bom: true, info: true }) as {
    record: TrackerRecord;
    info: { lines: number };
  }[];
  const rows: JobRowInput[] = [];
  const skipped: { line: number; reason: string }[] = [];
  for (const { record: r, info } of records) {
    const line = info.lines;
    const status = normaliseStatus(r.status ?? '');
    if (status === null) {
      skipped.push({ line, reason: `unknown status "${r.status}"` });
      continue;
    }
    const candidate = Object.fromEntries(
      Object.entries({
        jobId: text(r.job_id),
        company: text(r.company),
        role: text(r.role),
        location: text(r.location),
        score: num(r.score),
        verdict: text(r.verdict),
        status,
        screenVerdict: text(r.screen_verdict),
        screenScore: num(r.screen_score),
        screenAts: num(r.screen_ats),
        url: text(r.url),
        tailoredPdf: fileName(r.tailored_pdf),
        assessedOn: text(r.date_assessed),
      }).filter(([, v]) => v !== undefined),
    );
    const parsed = JobRowInput.safeParse(candidate);
    if (parsed.success) rows.push(parsed.data);
    else {
      const issue = parsed.error.issues[0]!;
      skipped.push({ line, reason: `${issue.path.join('.') || 'row'}: ${issue.message}` });
    }
  }
  return { rows, skipped };
}
