import { daysBetween, weekStart, type JobStatus, type TodayView } from '@career/shared';
import { ENTRY_VIEW_COLUMNS, toEntryView, type EntryRow } from './entryView';
import { toProjectView, type ProjectRow } from './projects';
import { cadenceStatements, readCadence } from './week';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export async function getToday(db: D1Database, day: string): Promise<TodayView> {
  const results = await db.batch([
    ...cadenceStatements(db, weekStart(day)),
    db.prepare('SELECT status, COUNT(*) AS n FROM jobs GROUP BY status'),
    db
      .prepare(
        `SELECT job_id AS jobId, company, role, follow_up_on AS followUpOn FROM jobs
         WHERE status = 'applied' AND follow_up_on IS NOT NULL AND follow_up_on <= ?
         ORDER BY follow_up_on, applied_at LIMIT 5`,
      )
      .bind(day),
    db.prepare(
      "SELECT name, position, weeks, stage, repo, shipped_at FROM projects WHERE stage = 'active' ORDER BY position LIMIT 1",
    ),
    db.prepare('SELECT date, label, criteria FROM milestones WHERE date >= ? ORDER BY date LIMIT 1').bind(day),
    db.prepare(`SELECT ${ENTRY_VIEW_COLUMNS} FROM entries WHERE day = ? ORDER BY ts DESC LIMIT 50`).bind(day),
  ]);

  const cadence = readCadence(results.slice(0, 3));
  const byStatus = new Map((results[3]!.results as { status: JobStatus; n: number }[]).map((r) => [r.status, r.n]));
  const pipeline = {
    new: byStatus.get('new') ?? 0,
    shouldApply: byStatus.get('should_apply') ?? 0,
    applied: byStatus.get('applied') ?? 0,
    interview: byStatus.get('interview') ?? 0,
    offer: byStatus.get('offer') ?? 0,
  };
  const followUpsDue = results[4]!.results as TodayView['followUpsDue'];
  const projectRow = results[5]!.results[0] as ProjectRow | undefined;
  const currentProject = projectRow ? toProjectView(projectRow) : null;
  const m = results[6]!.results[0] as { date: string; label: string; criteria: string } | undefined;
  const nextCheckpoint = m ? { ...m, daysLeft: daysBetween(day, m.date) } : null;
  const entries = (results[7]!.results as EntryRow[]).map(toEntryView);

  const top3: string[] = followUpsDue.map((f) => `Follow up with ${f.company} about ${f.role}`);
  const gap = (metric: string) => {
    const row = cadence.find((c) => c.metric === metric)!;
    return row.target === null ? 0 : Math.max(0, Math.ceil(row.target - row.actual));
  };
  const apps = gap('applications');
  if (apps > 0) top3.push(`Send ${plural(apps, 'more application')} this week`);
  if (pipeline.shouldApply > 0) top3.push(`Review ${plural(pipeline.shouldApply, 'job')} marked Should Apply`);
  const net = gap('networking');
  if (net > 0) top3.push(`Send ${plural(net, 'more networking message')}`);
  if (currentProject) top3.push(`Work on ${currentProject.name}`);

  return { day, top3: top3.slice(0, 3), pipeline, followUpsDue, cadence, currentProject, nextCheckpoint, entries };
}
