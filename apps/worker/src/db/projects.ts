import type { ProjectStage, ProjectView } from '@career/shared';

export type ProjectRow = {
  name: string;
  position: number;
  weeks: string;
  stage: ProjectStage;
  repo: string | null;
  shipped_at: string | null;
};

export function toProjectView(r: ProjectRow): ProjectView {
  const v: ProjectView = { name: r.name, position: r.position, weeks: r.weeks, stage: r.stage };
  if (r.repo) v.repo = r.repo;
  if (r.shipped_at) v.shippedAt = r.shipped_at;
  return v;
}

export async function listProjects(db: D1Database): Promise<ProjectView[]> {
  const res = await db
    .prepare('SELECT name, position, weeks, stage, repo, shipped_at FROM projects ORDER BY position')
    .all<ProjectRow>();
  return res.results.map(toProjectView);
}
