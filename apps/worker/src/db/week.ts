import { addDays, CADENCE_METRICS, WORK_KINDS, type CadenceMetric, type CadenceRow, type WeekView, type WorkKind } from '@career/shared';

/** Statements for the cadence of the week starting `ws`, in a fixed order; read with `readCadence`. */
export function cadenceStatements(db: D1Database, ws: string): D1PreparedStatement[] {
  const we = addDays(ws, 6);
  return [
    db
      .prepare("SELECT COUNT(*) AS n FROM job_events WHERE to_status = 'applied' AND day BETWEEN ? AND ?")
      .bind(ws, we),
    db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN kind = 'networking' THEN 1 ELSE 0 END), 0) AS networking,
           COALESCE(SUM(CASE WHEN kind = 'recruiter' THEN 1 ELSE 0 END), 0) AS recruiter,
           COALESCE(SUM(CASE WHEN kind = 'interview_practice' THEN COALESCE(value, 0) ELSE 0 END), 0) AS interview_practice
         FROM entries WHERE day BETWEEN ? AND ?`,
      )
      .bind(ws, we),
    db.prepare('SELECT metric, target FROM weekly_targets WHERE week_start = ?').bind(ws),
  ];
}

export function readCadence(results: D1Result[]): CadenceRow[] {
  const applications = (results[0]!.results[0] as { n: number }).n;
  const sums = results[1]!.results[0] as Record<'networking' | 'recruiter' | 'interview_practice', number>;
  const targets = new Map(
    (results[2]!.results as { metric: CadenceMetric; target: number }[]).map((r) => [r.metric, r.target]),
  );
  const actual: Record<CadenceMetric, number> = { applications, ...sums };
  return CADENCE_METRICS.map((metric) => ({ metric, target: targets.get(metric) ?? null, actual: actual[metric] }));
}

export async function getWeek(db: D1Database, weekStart: string): Promise<WeekView> {
  const we = addDays(weekStart, 6);
  const results = await db.batch([
    ...cadenceStatements(db, weekStart),
    db
      .prepare(
        `SELECT e.job_id AS jobId, j.company, j.role, e.day FROM job_events e JOIN jobs j ON j.job_id = e.job_id
         WHERE e.to_status = 'applied' AND e.day BETWEEN ? AND ? ORDER BY e.at`,
      )
      .bind(weekStart, we),
    db
      .prepare('SELECT kind, COUNT(*) AS n, COALESCE(SUM(value), 0) AS total FROM entries WHERE day BETWEEN ? AND ? GROUP BY kind')
      .bind(weekStart, we),
  ]);
  const counts = Object.fromEntries(WORK_KINDS.map((k) => [k, 0])) as Record<WorkKind, number>;
  const minutes = { interview_practice: 0, project: 0, course: 0 };
  for (const r of results[4]!.results as { kind: WorkKind; n: number; total: number }[]) {
    counts[r.kind] = r.n;
    if (r.kind in minutes) minutes[r.kind as keyof typeof minutes] = r.total;
  }
  return {
    weekStart,
    cadence: readCadence(results.slice(0, 3)),
    applied: results[3]!.results as WeekView['applied'],
    minutes,
    counts,
  };
}
