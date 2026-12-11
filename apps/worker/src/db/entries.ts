import { londonDay, type EntryInput } from '@career/shared';

function insertStatement(db: D1Database, e: EntryInput, source: string, now: Date): { stmt: D1PreparedStatement; id: string } {
  const ts = e.ts ? new Date(e.ts).toISOString() : now.toISOString();
  const id = crypto.randomUUID();
  const stmt = db
    .prepare(
      `INSERT OR IGNORE INTO entries (id, ts, day, kind, value, unit, text, tags, source, idempotency_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      ts,
      londonDay(ts),
      e.kind,
      e.value ?? null,
      e.unit ?? null,
      e.text ?? null,
      e.tags ? JSON.stringify(e.tags) : null,
      source,
      e.idempotencyKey ?? null,
      now.toISOString(),
    );
  return { stmt, id };
}

export async function insertEntry(
  db: D1Database,
  e: EntryInput,
  source: string,
  now: Date,
): Promise<{ id: string; created: boolean }> {
  const { stmt, id } = insertStatement(db, e, source, now);
  const res = await stmt.run();
  if (res.meta.changes > 0) return { id, created: true };
  const existing = await db
    .prepare('SELECT id FROM entries WHERE idempotency_key = ?')
    .bind(e.idempotencyKey ?? null)
    .first<{ id: string }>();
  return { id: existing?.id ?? id, created: false };
}

/** Inserts a batch of entries in one D1 batch; duplicates by idempotency key are ignored and counted. */
export async function insertEntries(
  db: D1Database,
  entries: EntryInput[],
  source: string,
  now: Date,
): Promise<{ created: number; duplicates: number }> {
  if (entries.length === 0) return { created: 0, duplicates: 0 };
  const results = await db.batch(entries.map((e) => insertStatement(db, e, source, now).stmt));
  const created = results.reduce((n, r) => n + (r.meta.changes > 0 ? 1 : 0), 0);
  return { created, duplicates: entries.length - created };
}
