const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "Sun 3 Jan" for a YYYY-MM-DD day. */
export const formatDay = (day: string): string => dayFmt.format(new Date(`${day}T00:00:00Z`)).replace(',', '');

export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

export const KIND_LABELS = {
  networking: 'Networking',
  recruiter: 'Recruiter',
  interview_practice: 'Interview practice',
  project: 'Project',
  course: 'Course',
  note: 'Note',
} as const;

export const MINUTE_KINDS = new Set(['interview_practice', 'project', 'course']);

export const METRIC_LABELS = {
  applications: 'Applications',
  networking: 'Networking messages',
  recruiter: 'Recruiter contacts',
  interview_practice: 'Interview practice (min)',
} as const;

export const STATUS_LABELS = {
  new: 'New',
  should_apply: 'Should apply',
  should_not_apply: 'Should not apply',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
} as const;
