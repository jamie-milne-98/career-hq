import { it, expect } from 'vitest';
import { pwaOptions } from './pwa.config';

it('lets navigations reach Access and never caches the API', () => {
  const wb = pwaOptions.workbox!;
  expect(wb.navigateFallback ?? null).toBeNull();
  const nav = wb.runtimeCaching!.find((r) => r.handler === 'NetworkFirst')!;
  expect(nav.options?.cacheableResponse?.statuses).toEqual([200]);
  expect(nav.options?.networkTimeoutSeconds).toBe(4);
  const matches = (path: string, mode: string) => wb.runtimeCaching!.some((r) =>
    typeof r.urlPattern === 'function' && r.urlPattern({ request: { mode }, url: new URL('https://x' + path) } as any));
  expect(matches('/', 'navigate')).toBe(true);
  for (const p of ['/api/today', '/ingest/jobs', '/mcp']) {
    expect(matches(p, 'cors')).toBe(false);
    expect(matches(p, 'navigate')).toBe(false);
  }
});

it('installs as a standalone app called Career HQ', () => {
  const m = pwaOptions.manifest as { name: string; short_name: string; display: string; start_url: string; icons: { sizes: string }[] };
  expect(m).toMatchObject({ name: 'Career HQ', short_name: 'Career HQ', display: 'standalone', start_url: '/' });
  expect(m.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
});
