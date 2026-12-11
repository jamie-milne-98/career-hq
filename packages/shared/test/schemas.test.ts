import { it, expect } from 'vitest';
import { EntryInput, JobRowInput, ReviewInput } from '../src/schemas';

const valid = { jobId: '1', company: 'Acme', role: 'Quant', status: 'new' };

it('refuses a Life entry kind', () => expect(EntryInput.safeParse({ kind: 'sleep' }).success).toBe(false));
it('refuses a non-normalised job status', () =>
  expect(JobRowInput.safeParse({ ...valid, status: 'Applied' }).success).toBe(false));
it('refuses a daily review', () =>
  expect(ReviewInput.safeParse({ day: '2026-12-20', kind: 'daily', fields: {} }).success).toBe(false));
it('accepts a valid job row', () => expect(JobRowInput.safeParse(valid).success).toBe(true));
