import { SELF } from 'cloudflare:test';
import { it, expect } from 'vitest';
it('answers /health', async () => {
  const res = await SELF.fetch('https://career.test/health');
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});

it('sends the private, noindex and no-frame headers', async () => {
  const res = await SELF.fetch('https://career.test/health');
  expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  expect(res.headers.get('X-Frame-Options')).toBe('DENY');
});
