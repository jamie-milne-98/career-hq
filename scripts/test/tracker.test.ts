import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { parseTracker, normaliseStatus } from '../tracker';
const csv = readFileSync(new URL('./fixtures/tracker.csv', import.meta.url), 'utf8');

it('keeps a quoted comma in the role', () =>
  expect(parseTracker(csv).rows.find((r) => r.jobId === '1001')!.role).toBe('Data Scientist, Pricing'));
it('normalises statuses', () => {
  expect(normaliseStatus('Should Apply')).toBe('should_apply');
  expect(normaliseStatus('Should-Not-Apply')).toBe('should_not_apply');
  expect(normaliseStatus('')).toBe('new');
  expect(normaliseStatus('Interviewing')).toBe('interview');
  expect(normaliseStatus('maybe')).toBeNull();
});
it('skips an unknown status with its line number', () =>
  expect(parseTracker(csv).skipped).toContainEqual({ line: 9, reason: 'unknown status "maybe"' }));
it('keeps only the PDF file name', () =>
  expect(parseTracker(csv).rows.find((r) => r.jobId === '1004')!.tailoredPdf).toBe('acme_cv.pdf'));
it('maps every valid row and leaves empty cells out', () => {
  const { rows } = parseTracker(csv);
  expect(rows).toHaveLength(7);
  const r = rows.find((x) => x.jobId === '1006')!;
  expect(r).toEqual({
    jobId: '1006', company: 'Woodgrove Bank', role: 'Data Analyst', location: 'Edinburgh', score: 5.5,
    verdict: 'Fair fit', url: 'https://example.com/jobs/1006', status: 'new', assessedOn: '2026-12-04',
  });
});
