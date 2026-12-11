import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { JobStatus, JobView } from '@career/shared';
import { EmptyState } from '../components/EmptyState';
import { useApi } from '../lib/context';
import { formatDay, STATUS_LABELS } from '../lib/format';
import { newIdempotencyKey, queryKeys } from '../lib/keys';
import { useSubmit } from '../lib/useSubmit';

const TABS: JobStatus[] = ['should_apply', 'applied', 'interview', 'offer', 'rejected'];
const NEXT: Partial<Record<JobStatus, JobStatus[]>> = {
  new: ['should_apply', 'applied'],
  should_apply: ['applied', 'rejected'],
  applied: ['interview', 'rejected'],
  interview: ['offer', 'rejected'],
  offer: ['rejected'],
};

function JobRow({ job }: { job: JobView }) {
  const submit = useSubmit();
  return (
    <li data-list-item tabIndex={-1} className="rounded-2xl bg-white p-4 ring-1 ring-gray-200 dark:bg-gray-900 dark:ring-gray-800">
      <p className="font-medium">{job.company}</p>
      <p>{job.role}</p>
      <p className="text-sm text-gray-500">
        {[
          job.score != null ? `Score ${job.score}` : null,
          job.followUpOn ? `Follow up ${formatDay(job.followUpOn)}` : null,
          job.tailoredPdf ?? null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {(NEXT[job.status] ?? []).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => submit(`/api/jobs/${encodeURIComponent(job.jobId)}/status`, { status: s }, newIdempotencyKey())}
            className="min-h-11 rounded-xl px-3 ring-1 ring-gray-300 dark:ring-gray-700"
          >
            Mark {STATUS_LABELS[s].toLowerCase()}
          </button>
        ))}
      </div>
    </li>
  );
}

export function Pipeline() {
  const api = useApi();
  const [tab, setTab] = useState<JobStatus>('should_apply');
  const q = useQuery({
    queryKey: queryKeys.jobs(tab),
    queryFn: () => api.get<JobView[]>(`/api/jobs?status=${tab}`),
  });
  return (
    <div>
      <div role="tablist" className="mb-4 flex gap-2 overflow-x-auto">
        {TABS.map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={tab === s}
            type="button"
            onClick={() => setTab(s)}
            className={`min-h-11 shrink-0 rounded-xl px-3 ${
              tab === s ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900' : 'ring-1 ring-gray-300 dark:ring-gray-700'
            }`}
          >
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>
      {q.isPending ? (
        <p className="text-gray-500">Loading</p>
      ) : q.isError ? (
        <p>Could not load jobs.</p>
      ) : q.data.length === 0 ? (
        <EmptyState>No jobs here yet</EmptyState>
      ) : (
        <ul className="space-y-3">
          {q.data.map((j) => (
            <JobRow key={j.jobId} job={j} />
          ))}
        </ul>
      )}
    </div>
  );
}
