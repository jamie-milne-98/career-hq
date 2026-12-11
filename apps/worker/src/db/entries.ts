import { londonDay, type EntryInput } from '@career/shared';

export async function insertEntry(
  db: D1Database,
  e: EntryInput,
  source: string,
  now: Date,
): Promise<{ id: string; created: boolean }> {
  const ts = e.ts ? new Date(e.ts).toISOString() : now.toISOString();
  const id = crypto.randomUUID();
  const res = await db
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
    )
    .run();
  if (res.meta.changes > 0) return { id, created: true };
  const existing = await db
    .prepare('SELECT id FROM entries WHERE idempotency_key = ?')
    .bind(e.idempotencyKey ?? null)
    .first<{ id: string }>();
  return { id: existing?.id ?? id, created: false };
}
