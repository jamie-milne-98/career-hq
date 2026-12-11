import type { SearchResult } from '@career/shared';
import { ENTRY_VIEW_COLUMNS, toEntryView, type EntryRow } from './entryView';
import { JOB_VIEW_COLUMNS, toJobView } from './jobs';

const likePattern = (q: string) => `%${q.toLowerCase().replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;

export async function search(db: D1Database, q: string, from?: string, to?: string): Promise<SearchResult> {
  const p = likePattern(q);
  const [entries, jobs] = await db.batch([
    db
      .prepare(
        `SELECT ${ENTRY_VIEW_COLUMNS} FROM entries
         WHERE (LOWER(COALESCE(text, '')) LIKE ?1 ESCAPE '\\' OR LOWER(kind) LIKE ?1 ESCAPE '\\')
           AND (?2 IS NULL OR day >= ?2) AND (?3 IS NULL OR day <= ?3)
         ORDER BY ts DESC LIMIT 50`,
      )
      .bind(p, from ?? null, to ?? null),
    db
      .prepare(
        `SELECT ${JOB_VIEW_COLUMNS} FROM jobs
         WHERE LOWER(company) LIKE ?1 ESCAPE '\\' OR LOWER(role) LIKE ?1 ESCAPE '\\'
         ORDER BY updated_at DESC LIMIT 50`,
      )
      .bind(p),
  ]);
  return {
    entries: (entries!.results as EntryRow[]).map(toEntryView),
    jobs: (jobs!.results as Parameters<typeof toJobView>[0][]).map(toJobView),
  };
}
