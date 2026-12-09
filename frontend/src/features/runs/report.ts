import { z } from 'zod';

import { DefectInput, type RunTest } from '@/types';

import { capitalize, firstSentence } from './words';

export type Source = { n: number; kind: 'failed' | 'blocked' };

export const ReportForm = DefectInput.pick({
  title: true,
  severity: true,
  expected: true,
  actual: true,
  environment: true,
}).extend({ assigneeId: z.string().min(1, 'Choose who fixes it.') });
export type ReportForm = z.infer<typeof ReportForm>;

export function reportValues(
  test: RunTest,
  { n }: Source,
  actual: string,
  environment: string,
  assigneeId: string,
): ReportForm {
  const step = test.testCase.steps.find((item) => item.n === n);
  return {
    title: actual ? firstSentence(actual) : '',
    severity: 'high',
    assigneeId,
    expected: step ? capitalize(step.expected) : '',
    actual,
    environment,
  };
}

export function reportInput(test: RunTest, { n }: Source, values: ReportForm): DefectInput {
  return {
    ...values,
    steps: test.testCase.steps.filter((step) => step.n <= n).map((step) => step.action),
    source: { run: test.run.number, testCaseId: test.testCase.id, step: n },
  };
}
