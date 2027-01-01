import type { Membership, NotificationKey } from '@/types';

export type Option = { key: NotificationKey; label: string; detail: string };

const review: Option[] = [
  {
    key: 'analysis-ready',
    label: 'AI analysis is ready to review',
    detail: 'After an SRS is uploaded or re-analyzed.',
  },
  { key: 'test-failed', label: 'A test fails', detail: 'With the defect, if one was reported.' },
  { key: 'defect-reopened', label: 'A defect is reopened', detail: 'A fix didn’t pass retest.' },
  { key: 'member-joined', label: 'Someone joins a project', detail: 'When an invite is accepted.' },
];

const testing: Option[] = [
  {
    key: 'tests-assigned',
    label: 'I’m assigned test cases',
    detail: 'Single assignments and bulk ones.',
  },
  {
    key: 'retest-ready',
    label: 'A defect is ready for my retest',
    detail: 'The developer marked it fixed.',
  },
  {
    key: 'review-decision',
    label: 'Something I wrote is approved or rejected',
    detail: 'Scenarios and test cases you edited.',
  },
  {
    key: 'run-started',
    label: 'A test run I’m in starts',
    detail: 'With the list of tests that are yours.',
  },
];

const fixing: Option[] = [
  {
    key: 'defect-assigned',
    label: 'A defect is assigned to me',
    detail: 'Includes defects reassigned from someone else.',
  },
  {
    key: 'fix-failed-retest',
    label: 'A defect I fixed fails retest',
    detail: 'It comes back to you as Reopened.',
  },
  { key: 'fix-closed', label: 'A defect I fixed is closed', detail: 'It passed retest.' },
];

// The settings are per account, but what matters depends on the work each project gives the person,
// so the list covers every kind of work they do in any project.
export function optionsFor(memberships: Membership[]) {
  const capabilities = new Set(memberships.flatMap(({ capabilities }) => capabilities));
  const kinds = new Set([
    ...(capabilities.has('approve') ? ['review'] : []),
    ...(capabilities.has('test') ? ['testing'] : []),
    ...(capabilities.has('fix') ? ['fixing'] : []),
  ]);
  return [
    ...(kinds.has('review') ? review : []),
    ...(kinds.has('testing') ? testing : []),
    ...(kinds.has('fixing') ? fixing : []),
  ];
}
