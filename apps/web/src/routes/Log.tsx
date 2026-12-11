import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { SearchResult } from '@career/shared';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { QuickLogForm } from '../components/QuickLogForm';
import { useApi } from '../lib/context';
import { formatDay, KIND_LABELS, STATUS_LABELS } from '../lib/format';
import { queryKeys } from '../lib/keys';

export function Log() {
  const api = useApi();
  const [q, setQ] = useState('');
  const term = q.trim();
  const results = useQuery({
    queryKey: queryKeys.search(term),
    queryFn: () => api.get<SearchResult>(`/api/search?q=${encodeURIComponent(term)}`),
    enabled: term.length > 0,
  });
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Quick log">
        <QuickLogForm />
      </Card>
      <Card title="Search">
        <input
          id="search"
          type="search"
          placeholder="Search entries and jobs"
          aria-label="Search entries and jobs"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="mb-3 min-h-11 w-full rounded-xl bg-white px-3 ring-1 ring-gray-300 dark:bg-gray-900 dark:ring-gray-700"
        />
        {term && results.data && results.data.entries.length + results.data.jobs.length === 0 && (
          <EmptyState>No matches</EmptyState>
        )}
        {results.data && (
          <ul className="space-y-1">
            {results.data.jobs.map((j) => (
              <li key={`j-${j.jobId}`} data-list-item tabIndex={-1}>
                {j.company}, {j.role} <span className="text-gray-500">· {STATUS_LABELS[j.status]}</span>
              </li>
            ))}
            {results.data.entries.map((e) => (
              <li key={e.id} data-list-item tabIndex={-1}>
                <span className="text-gray-500">
                  {formatDay(e.day)} · {KIND_LABELS[e.kind]}
                </span>
                {e.text && <> · {e.text}</>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
