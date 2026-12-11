import { render, screen } from '@testing-library/react';
import { it, expect } from 'vitest';
import type { TodayView } from '@career/shared';
import { TodayScreen } from './Today';

const empty: TodayView = {
  day: '2026-12-14',
  top3: [],
  pipeline: { new: 0, shouldApply: 0, applied: 0, interview: 0, offer: 0 },
  followUpsDue: [],
  cadence: [
    { metric: 'applications', target: null, actual: 0 },
    { metric: 'networking', target: null, actual: 0 },
    { metric: 'recruiter', target: null, actual: 0 },
    { metric: 'interview_practice', target: null, actual: 0 },
  ],
  currentProject: null,
  nextCheckpoint: null,
  entries: [],
};

it('renders empty states without throwing', () => {
  render(<TodayScreen today={empty} />);
  expect(screen.getByText('Nothing to do yet')).toBeInTheDocument();
  expect(screen.getByText('No follow-ups due')).toBeInTheDocument();
  expect(screen.getByText('No active project')).toBeInTheDocument();
  expect(screen.getByText('No checkpoint set')).toBeInTheDocument();
  expect(screen.getByText('Nothing logged today')).toBeInTheDocument();
  expect(screen.getAllByText('no target yet')).toHaveLength(4);
});

it('shows the checkpoint countdown', () => {
  render(<TodayScreen today={{ ...empty, nextCheckpoint: { date: '2027-01-03', label: 'Phase 0 complete', criteria: '', daysLeft: 20 } }} />);
  expect(screen.getByText('Sun 3 Jan')).toBeInTheDocument();
  expect(screen.getByText('20 days left')).toBeInTheDocument();
});
