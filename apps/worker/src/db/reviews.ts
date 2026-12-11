import type { ReviewInput } from '@career/shared';

export async function addReview(db: D1Database, r: ReviewInput, source: string, now: Date): Promise<{ id: string }> {
  const at = now.toISOString();
  const row = await db
    .prepare(
      `INSERT INTO reviews (id, day, kind, fields, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (day, kind) DO UPDATE SET fields = excluded.fields, source = excluded.source, updated_at = excluded.updated_at
       RETURNING id`,
    )
    .bind(crypto.randomUUID(), r.day, r.kind, JSON.stringify(r.fields), source, at, at)
    .first<{ id: string }>();
  return { id: row!.id };
}
