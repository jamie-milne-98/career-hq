import { z } from 'zod';

export const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
export type Day = z.infer<typeof Day>;

const IsoDateTime = z.iso.datetime({ offset: true });

export const WORK_KINDS = ['networking', 'recruiter', 'interview_practice', 'project', 'course', 'note'] as const;
export const WorkKind = z.enum(WORK_KINDS);
export type WorkKind = z.infer<typeof WorkKind>;

export const EntryInput = z.object({
  kind: WorkKind,
  value: z.number().min(0).optional(),
  unit: z.enum(['min', 'count']).optional(),
  text: z.string().max(2000).optional(),
  ts: IsoDateTime.optional(),
  tags: z.array(z.string().max(40)).max(10).optional(),
  idempotencyKey: z.string().min(8).max(100).optional(),
});
export type EntryInput = z.infer<typeof EntryInput>;

export const JOB_STATUSES = ['new', 'should_apply', 'should_not_apply', 'applied', 'interview', 'offer', 'rejected'] as const;
export const JobStatus = z.enum(JOB_STATUSES);
export type JobStatus = z.infer<typeof JobStatus>;

export const STATUS_RANK: Record<JobStatus, number> = {
  new: 0,
  should_apply: 1,
  should_not_apply: 1,
  applied: 2,
  interview: 3,
  offer: 4,
  rejected: 5,
};

export const JobRowInput = z.object({
  jobId: z.string().min(1).max(64),
  company: z.string().min(1).max(200),
  role: z.string().min(1).max(200),
  location: z.string().max(200).optional(),
  score: z.number().optional(),
  verdict: z.string().max(100).optional(),
  status: JobStatus,
  screenVerdict: z.string().max(100).optional(),
  screenScore: z.number().optional(),
  screenAts: z.number().optional(),
  url: z.url().optional(),
  tailoredPdf: z.string().max(200).optional(),
  assessedOn: Day.optional(),
});
export type JobRowInput = z.infer<typeof JobRowInput>;

export const JobStatusChange = z.object({
  status: JobStatus,
  at: IsoDateTime.optional(),
  channel: z.string().max(60).optional(),
  followUpOn: Day.optional(),
});
export type JobStatusChange = z.infer<typeof JobStatusChange>;

export const ReviewFields = z.object({
  wins: z.array(z.string().max(300)).max(5).optional(),
  blockers: z.array(z.string().max(300)).max(5).optional(),
  nextTop3: z.array(z.string().max(200)).max(3).optional(),
  notes: z.string().max(5000).optional(),
  aiSummary: z.string().max(5000).optional(),
});
export type ReviewFields = z.infer<typeof ReviewFields>;

export const ReviewKind = z.enum(['weekly', 'monthly']);
export const ReviewInput = z.object({ day: Day, kind: ReviewKind, fields: ReviewFields });
export type ReviewInput = z.infer<typeof ReviewInput>;

export const CADENCE_METRICS = ['applications', 'networking', 'recruiter', 'interview_practice'] as const;
export const CadenceMetric = z.enum(CADENCE_METRICS);
export type CadenceMetric = z.infer<typeof CadenceMetric>;

export const ProjectStage = z.enum(['planned', 'active', 'shipped']);
export type ProjectStage = z.infer<typeof ProjectStage>;

// View types
export type JobView = {
  jobId: string;
  company: string;
  role: string;
  location?: string;
  score?: number;
  status: JobStatus;
  url?: string;
  followUpOn?: string;
  appliedAt?: string;
  tailoredPdf?: string;
};

export type ProjectView = {
  name: string;
  position: number;
  weeks: string;
  stage: ProjectStage;
  repo?: string;
  shippedAt?: string;
};

export type CadenceRow = { metric: CadenceMetric; target: number | null; actual: number };

export type EntryView = {
  id: string;
  ts: string;
  day: string;
  kind: WorkKind;
  value?: number;
  unit?: string;
  text?: string;
};

export type TodayView = {
  day: string;
  top3: string[];
  pipeline: { new: number; shouldApply: number; applied: number; interview: number; offer: number };
  followUpsDue: { jobId: string; company: string; role: string; followUpOn: string }[];
  cadence: CadenceRow[];
  currentProject: ProjectView | null;
  nextCheckpoint: { date: string; label: string; criteria: string; daysLeft: number } | null;
  entries: EntryView[];
};

export type WeekView = {
  weekStart: string;
  cadence: CadenceRow[];
  applied: { jobId: string; company: string; role: string; day: string }[];
  minutes: { interview_practice: number; project: number; course: number };
  counts: Record<WorkKind, number>;
};

export type SearchResult = { entries: EntryView[]; jobs: JobView[] };
