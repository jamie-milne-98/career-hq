import { it, expect } from 'vitest';
import { createApi, SignedOutError } from './api';

it('treats an Access redirect as signed out', async () => {
  const api = createApi(async () => ({ type: 'opaqueredirect', status: 0, ok: false }) as Response);
  await expect(api.get('/api/today')).rejects.toBeInstanceOf(SignedOutError);
});
it('treats a 401 as signed out', async () => {
  const api = createApi(async () => new Response('{}', { status: 401 }));
  await expect(api.get('/api/today')).rejects.toBeInstanceOf(SignedOutError);
});
it('treats a network error while online as signed out', async () => {
  const api = createApi(async () => { throw new TypeError('Failed to fetch'); });
  await expect(api.get('/api/today')).rejects.toBeInstanceOf(SignedOutError);
});
it('sends manual redirects, credentials and the idempotency key', async () => {
  let seen: RequestInit | undefined;
  const api = createApi(async (_url, init) => { seen = init; return new Response('{"id":"1"}', { status: 201 }); });
  expect(await api.post('/api/entries', { kind: 'note' }, { idempotencyKey: 'k-00000001' })).toEqual({ id: '1' });
  expect(seen).toMatchObject({ method: 'POST', redirect: 'manual', credentials: 'include' });
  expect(new Headers(seen!.headers).get('Idempotency-Key')).toBe('k-00000001');
});
