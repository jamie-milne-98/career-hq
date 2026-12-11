// Pure: no Node imports, so the Worker tests can run it inside workerd.
import { addDays, weekStart, type CadenceMetric } from '@career/shared';

export type Plan = {
  projects: { name: string; position: number; weeks: string; stage: 'planned' | 'active' | 'shipped'; repo?: string }[];
  milestones: { date: string; label: string; criteria: string }[];
  weeklyTargets: { from: string; to: string; metric: CadenceMetric; target: number }[];
};

const str = (v: string | undefined | null) => (v == null || v === '' ? 'NULL' : `'${v.replace(/'/g, "''")}'`);
const text = (v: string) => `'${v.replace(/'/g, "''")}'`;
const num = (n: number) => {
  if (!Number.isFinite(n)) throw new RangeError(`not a number: ${n}`);
  return String(n);
};
const NEW_ID = 'lower(hex(randomblob(16)))';

/** One idempotent upsert per row, keyed on the natural key of each table. */
export function buildSeedSql(plan: Plan): string[] {
  const out: string[] = [];
  for (const p of plan.projects) {
    out.push(
      `INSERT INTO projects (id, name, position, weeks, stage, repo) VALUES (${NEW_ID}, ${text(p.name)}, ${num(p.position)}, ${text(p.weeks)}, ${text(p.stage)}, ${str(p.repo)}) ` +
        `ON CONFLICT (name) DO UPDATE SET position = excluded.position, weeks = excluded.weeks, stage = excluded.stage, repo = excluded.repo`,
    );
  }
  for (const m of plan.milestones) {
    out.push(
      `INSERT INTO milestones (id, date, label, criteria) VALUES (${NEW_ID}, ${text(m.date)}, ${text(m.label)}, ${text(m.criteria)}) ` +
        `ON CONFLICT (date, label) DO UPDATE SET criteria = excluded.criteria`,
    );
  }
  for (const t of plan.weeklyTargets) {
    for (let w = weekStart(t.from); w <= t.to; w = addDays(w, 7)) {
      out.push(
        `INSERT INTO weekly_targets (week_start, metric, target) VALUES (${text(w)}, ${text(t.metric)}, ${num(t.target)}) ` +
          `ON CONFLICT (week_start, metric) DO UPDATE SET target = excluded.target`,
      );
    }
  }
  return out;
}
