import { useQuery } from '@tanstack/react-query';
import type { TodayView } from '@career/shared';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { useApi } from '../lib/context';
import { formatDay, KIND_LABELS, METRIC_LABELS, plural } from '../lib/format';
import { queryKeys } from '../lib/keys';

export function TodayScreen({ today }: { today: TodayView }) {
  const { top3, cadence, followUpsDue, pipeline, currentProject, nextCheckpoint, entries } = today;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Top 3">
        {top3.length === 0 ? (
          <EmptyState>Nothing to do yet</EmptyState>
        ) : (
          <ol className="list-decimal space-y-1 pl-5">
            {top3.map((t) => (
              <li key={t} data-list-item tabIndex={-1}>
                {t}
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card title="This week">
        <ul className="space-y-1">
          {cadence.map((c) => (
            <li key={c.metric} className="flex justify-between gap-2">
              <span>{METRIC_LABELS[c.metric]}</span>
              <span className="tabular-nums text-gray-600 dark:text-gray-300">
                {c.target === null ? (
                  <>
                    {c.actual} · <span>no target yet</span>
                  </>
                ) : (
                  `${c.actual} / ${c.target}`
                )}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Follow-ups due">
        {followUpsDue.length === 0 ? (
          <EmptyState>No follow-ups due</EmptyState>
        ) : (
          <ul className="space-y-1">
            {followUpsDue.map((f) => (
              <li key={f.jobId} data-list-item tabIndex={-1}>
                {f.company}, {f.role} <span className="text-gray-500">since {formatDay(f.followUpOn)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Pipeline">
        <dl className="grid grid-cols-5 gap-2 text-center">
          {(
            [
              ['New', pipeline.new],
              ['Should apply', pipeline.shouldApply],
              ['Applied', pipeline.applied],
              ['Interview', pipeline.interview],
              ['Offer', pipeline.offer],
            ] as const
          ).map(([label, n]) => (
            <div key={label}>
              <dd className="text-2xl font-semibold tabular-nums">{n}</dd>
              <dt className="text-xs text-gray-500">{label}</dt>
            </div>
          ))}
        </dl>
      </Card>

      <Card title="Current project">
        {currentProject ? (
          <p>
            {currentProject.name}
            {currentProject.weeks && <span className="text-gray-500"> · weeks {currentProject.weeks}</span>}
          </p>
        ) : (
          <EmptyState>No active project</EmptyState>
        )}
      </Card>

      <Card title="Next checkpoint">
        {nextCheckpoint ? (
          <div>
            <p className="font-medium">{formatDay(nextCheckpoint.date)}</p>
            <p>{nextCheckpoint.label}</p>
            <p className="text-sm text-gray-500">
              {nextCheckpoint.daysLeft === 0 ? 'Today' : plural(nextCheckpoint.daysLeft, 'day') + ' left'}
            </p>
          </div>
        ) : (
          <EmptyState>No checkpoint set</EmptyState>
        )}
      </Card>

      <div className="md:col-span-2">
        <Card title="Today's entries">
          {entries.length === 0 ? (
            <EmptyState>Nothing logged today</EmptyState>
          ) : (
            <ul className="space-y-1">
              {entries.map((e) => (
                <li key={e.id} data-list-item tabIndex={-1}>
                  <span className="text-gray-500">{KIND_LABELS[e.kind]}</span>
                  {e.value != null && <span className="text-gray-500"> · {e.value} min</span>}
                  {e.text && <> · {e.text}</>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

export function Today() {
  const api = useApi();
  const q = useQuery({ queryKey: queryKeys.today, queryFn: () => api.get<TodayView>('/api/today') });
  if (q.isPending) return <p className="text-gray-500">Loading</p>;
  if (q.isError) return <p>Could not load Today. Pull to refresh or try again shortly.</p>;
  return <TodayScreen today={q.data} />;
}
