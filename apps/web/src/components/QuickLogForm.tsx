import { useState, type FormEvent } from 'react';
import { WORK_KINDS, type WorkKind } from '@career/shared';
import { KIND_LABELS, MINUTE_KINDS } from '../lib/format';
import { newIdempotencyKey } from '../lib/keys';
import { useSubmit } from '../lib/useSubmit';

export function QuickLogForm({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const submit = useSubmit();
  const [kind, setKind] = useState<WorkKind>('networking');
  const [text, setText] = useState('');
  const [minutes, setMinutes] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const needsMinutes = MINUTE_KINDS.has(kind);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = { kind, idempotencyKey: newIdempotencyKey() };
    if (text.trim()) body.text = text.trim();
    if (needsMinutes && minutes) {
      body.value = Number(minutes);
      body.unit = 'min';
    }
    const { queued } = await submit('/api/entries', body, body.idempotencyKey as string);
    setText('');
    setMinutes('');
    setStatus(queued ? 'Saved on this device. It will send when you are back online.' : 'Logged');
    onDone?.();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Kind</legend>
        <div className="flex flex-wrap gap-2">
          {WORK_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={`min-h-11 rounded-xl px-3 ring-1 ${
                kind === k
                  ? 'bg-gray-900 text-white ring-gray-900 dark:bg-white dark:text-gray-900'
                  : 'ring-gray-300 dark:ring-gray-700'
              }`}
            >
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>
      </fieldset>
      {needsMinutes && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Minutes</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            className="min-h-11 w-full rounded-xl bg-white px-3 ring-1 ring-gray-300 dark:bg-gray-900 dark:ring-gray-700"
          />
        </label>
      )}
      <label className="block">
        <span className="mb-1 block text-sm font-medium">What happened</span>
        <input
          type="text"
          autoFocus={autoFocus}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-11 w-full rounded-xl bg-white px-3 ring-1 ring-gray-300 dark:bg-gray-900 dark:ring-gray-700"
        />
      </label>
      <button type="submit" className="min-h-11 w-full rounded-xl bg-blue-600 px-4 font-medium text-white">
        Log it
      </button>
      {status && (
        <p role="status" className="text-sm text-gray-600 dark:text-gray-300">
          {status}
        </p>
      )}
    </form>
  );
}
