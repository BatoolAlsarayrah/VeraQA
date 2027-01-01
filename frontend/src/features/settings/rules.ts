import type { Settings } from '@/types';

type Rule = {
  label: string;
  description: string;
  key?: Exclude<keyof Settings['rules'], 'rejectReason'>;
};

export const rules: Rule[] = [
  {
    label: 'AI output stays a draft until approved',
    description: 'Approved work is never overwritten by the AI.',
  },
  {
    label: 'Ask for a reason when rejecting',
    description: 'The reason is shown to the person who wrote or generated it.',
  },
  {
    label: 'Retest before closing a defect',
    description: 'A defect closes only after a passed retest. Developers can’t close one.',
  },
  {
    key: 'bulkApproval',
    label: 'Allow bulk approval',
    description: 'Approve several requirements, scenarios or test cases at once.',
  },
  {
    key: 'engineersReportDefects',
    label: 'QA engineers can report defects',
    description: 'Turn off so only QA leads and project managers can report defects.',
  },
];

export const checks: { key: keyof Settings['ai']; label: string; description: string }[] = [
  {
    key: 'flagVague',
    label: 'Flag vague wording',
    description: 'Words like “fast”, “user-friendly” or “quickly”.',
  },
  {
    key: 'flagMissing',
    label: 'Flag missing information',
    description: 'Limits, error cases, and who can do what.',
  },
  {
    key: 'flagContradictions',
    label: 'Flag contradictions',
    description: 'Requirements that can’t both be true.',
  },
  {
    key: 'suggestRewrites',
    label: 'Suggest a rewrite',
    description: 'Offer clearer wording the reviewer can accept or edit.',
  },
];

export const languages: { value: Settings['language']; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'Arabic' },
];

