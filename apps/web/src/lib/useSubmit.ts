import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useApi } from './context';
import { outbox, type OutboxItem } from './outbox';

/** Sends everything in the outbox; on sign-out, goes to the sign-in screen and keeps the queue. */
export function useFlush() {
  const api = useApi();
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useCallback(async () => {
    let signedOut = false;
    const res = await outbox.flush(async (item: OutboxItem) => {
      try {
        const r = await api.send(item.path, item.body, { idempotencyKey: item.idempotencyKey });
        if (r.status === 401) signedOut = true;
        return r;
      } catch (e) {
        if (e instanceof Error && e.name === 'SignedOutError') signedOut = true;
        throw e;
      }
    });
    if (res.sent > 0) await qc.invalidateQueries();
    if (signedOut) navigate('/signed-out');
    return res;
  }, [api, qc, navigate]);
}

/** Queues a write in the outbox, then tries to send it straight away. */
export function useSubmit() {
  const flush = useFlush();
  return useCallback(
    async (path: string, body: unknown, idempotencyKey: string) => {
      await outbox.enqueue({ path, body, idempotencyKey });
      const res = await flush();
      return { queued: res.remaining > 0 };
    },
    [flush],
  );
}
