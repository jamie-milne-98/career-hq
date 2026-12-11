import type { Context } from 'hono';
import type { z } from 'zod';

/** Parses a JSON body against a schema; returns the data or a ready 400 response. Never echoes the body. */
export async function parseJson<S extends z.ZodType>(
  c: Context,
  schema: S,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; res: Response }> {
  // Only JSON: a cross-site form can send text/plain without a CORS preflight.
  if (!/^application\/json\b/i.test(c.req.header('content-type') ?? '')) {
    return { ok: false, res: c.json({ error: 'invalid', issues: [{ message: 'content-type must be application/json' }] }, 400) };
  }
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return { ok: false, res: c.json({ error: 'invalid', issues: [{ message: 'body must be JSON' }] }, 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, res: invalid(c, parsed.error) };
  return { ok: true, data: parsed.data };
}

export function invalid(c: Context, error: z.ZodError): Response {
  const issues = error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  return c.json({ error: 'invalid', issues }, 400);
}
