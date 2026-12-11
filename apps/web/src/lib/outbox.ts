import { openDB, type IDBPDatabase } from 'idb';
import { SignedOutError } from './api';

export type OutboxItem = { path: string; body: unknown; idempotencyKey: string };
type Stored = OutboxItem & { queuedAt: number };

const DB_NAME = 'career-hq';
const STORE = 'outbox';

let dbPromise: Promise<IDBPDatabase> | null = null;
const db = () =>
  (dbPromise ??= openDB(DB_NAME, 1, {
    upgrade(d) {
      d.createObjectStore(STORE, { keyPath: 'idempotencyKey' });
    },
  }));

let seq = 0;

async function list(): Promise<OutboxItem[]> {
  const all = (await (await db()).getAll(STORE)) as Stored[];
  return all.sort((a, b) => a.queuedAt - b.queuedAt).map(({ path, body, idempotencyKey }) => ({ path, body, idempotencyKey }));
}

/**
 * Writes waiting to reach the Worker. Items keep their idempotency key across retries, so a write
 * that reached the server before the reply was lost is not counted twice.
 */
export const outbox = {
  async enqueue(item: OutboxItem): Promise<void> {
    await (await db()).put(STORE, { ...item, queuedAt: Date.now() * 1000 + (seq++ % 1000) } satisfies Stored);
  },

  list,

  async clear(): Promise<void> {
    await (await db()).clear(STORE);
  },

  /** Sends queued items in order. Stops (keeping the rest) when offline, signed out or the server is failing. */
  async flush(send: (item: OutboxItem) => Promise<Response>): Promise<{ sent: number; remaining: number }> {
    let sent = 0;
    for (const item of await list()) {
      let res: Response;
      try {
        res = await send(item);
      } catch (e) {
        if (e instanceof SignedOutError || e instanceof TypeError) break;
        throw e;
      }
      if (res.status === 401 || res.status >= 500 || res.type === 'opaqueredirect') break;
      // 2xx is done; any other 4xx will never succeed, so drop it rather than block the queue.
      await (await db()).delete(STORE, item.idempotencyKey);
      if (res.ok) sent++;
    }
    return { sent, remaining: (await list()).length };
  },
};
