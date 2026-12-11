import { describe, it, expect } from 'vitest';
import { londonDay, weekStart, addDays, daysBetween } from '../src/time';

describe('londonDay', () => {
  it('uses GMT in winter', () => expect(londonDay('2026-12-10T23:30:00Z')).toBe('2026-12-10'));
  it('uses BST in summer', () => expect(londonDay('2027-06-01T23:30:00Z')).toBe('2027-06-02'));
  it('handles the spring switch', () => {
    expect(londonDay('2027-03-27T23:59:00Z')).toBe('2027-03-27');
    expect(londonDay('2027-03-28T00:30:00Z')).toBe('2027-03-28');
  });
  it('handles the autumn switch', () => {
    expect(londonDay('2027-10-30T23:30:00Z')).toBe('2027-10-31');
    expect(londonDay('2027-10-31T23:30:00Z')).toBe('2027-10-31');
  });
});

describe('weekStart, addDays and daysBetween', () => {
  it('returns the Monday', () => {
    expect(weekStart('2026-12-13')).toBe('2026-12-07');
    expect(weekStart('2026-12-14')).toBe('2026-12-14');
  });
  it('crosses month and year ends', () => expect(addDays('2026-12-31', 1)).toBe('2027-01-01'));
  it('counts calendar days', () => expect(daysBetween('2026-12-14', '2027-01-03')).toBe(20));
});
