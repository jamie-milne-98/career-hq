import 'fake-indexeddb/auto';
import { beforeEach, it, expect } from 'vitest';
import { SignedOutError } from './api';
import { outbox } from './outbox';

beforeEach(() => outbox.clear());

it('queues while offline and sends once with the same key', async () => {
  await outbox.enqueue({ path: '/api/entries', body: { kind: 'networking' }, idempotencyKey: 'abc-00000001' });
  const keys: string[] = [];
  expect(await outbox.flush(async () => { throw new TypeError('offline'); })).toEqual({ sent: 0, remaining: 1 });
  const ok = async (item: { idempotencyKey: string }) => { keys.push(item.idempotencyKey); return new Response(null, { status: 201 }); };
  expect(await outbox.flush(ok)).toEqual({ sent: 1, remaining: 0 });
  expect(await outbox.flush(ok)).toEqual({ sent: 0, remaining: 0 });
  expect(keys).toEqual(['abc-00000001']);
});

it('keeps everything when signed out', async () => {
  await outbox.enqueue({ path: '/api/entries', body: { kind: 'note' }, idempotencyKey: 'abc-00000002' });
  await outbox.enqueue({ path: '/api/entries', body: { kind: 'note' }, idempotencyKey: 'abc-00000003' });
  expect(await outbox.flush(async () => { throw new SignedOutError(); })).toEqual({ sent: 0, remaining: 2 });
  expect(await outbox.flush(async () => new Response(null, { status: 401 }))).toEqual({ sent: 0, remaining: 2 });
});

it('drops a 400 item but keeps a 503 item', async () => {
  await outbox.enqueue({ path: '/api/entries', body: { kind: 'bad' }, idempotencyKey: 'abc-00000004' });
  await outbox.enqueue({ path: '/api/entries', body: { kind: 'note' }, idempotencyKey: 'abc-00000005' });
  const send = async (item: { idempotencyKey: string }) =>
    new Response(null, { status: item.idempotencyKey === 'abc-00000004' ? 400 : 503 });
  expect(await outbox.flush(send)).toEqual({ sent: 0, remaining: 1 });
  expect((await outbox.list()).map((i) => i.idempotencyKey)).toEqual(['abc-00000005']);
});
