const RAW_LIMIT = 100_000;
const RAW_KEEP_DAYS = 30;

export async function recordSyncRun(
  db: D1Database,
  run: { source: string; kind: string; ok: boolean; rows: number; error?: string; raw?: string },
  now: Date,
): Promise<void> {
  const cutoff = new Date(now.getTime() - RAW_KEEP_DAYS * 86_400_000).toISOString();
  await db.batch([
    db
      .prepare('INSERT INTO sync_runs (id, source, kind, ok, rows, error, raw, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(
        crypto.randomUUID(),
        run.source,
        run.kind,
        run.ok ? 1 : 0,
        run.rows,
        run.error ?? null,
        run.raw === undefined ? null : run.raw.slice(0, RAW_LIMIT),
        now.toISOString(),
      ),
    db.prepare('UPDATE sync_runs SET raw = NULL WHERE at < ? AND raw IS NOT NULL').bind(cutoff),
  ]);
}
