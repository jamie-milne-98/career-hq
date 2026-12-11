import type { EntryView, WorkKind } from '@career/shared';

export type EntryRow = {
  id: string;
  ts: string;
  day: string;
  kind: WorkKind;
  value: number | null;
  unit: string | null;
  text: string | null;
};

export const ENTRY_VIEW_COLUMNS = 'id, ts, day, kind, value, unit, text';

export function toEntryView(r: EntryRow): EntryView {
  const v: EntryView = { id: r.id, ts: r.ts, day: r.day, kind: r.kind };
  if (r.value != null) v.value = r.value;
  if (r.unit != null) v.unit = r.unit;
  if (r.text != null) v.text = r.text;
  return v;
}
