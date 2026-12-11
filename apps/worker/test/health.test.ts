import { SELF } from 'cloudflare:test';
import { it, expect } from 'vitest';
it('answers /health', async () => {
  const res = await SELF.fetch('https://career.test/health');
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});
