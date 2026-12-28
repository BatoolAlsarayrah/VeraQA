import { z } from 'zod';

import { DefectInput, type RunTest, TestDataRows } from '@/types';

import { capitalize, firstSentence } from './words';

export type Source = { n: number; kind: 'failed' | 'blocked' };

export const ReportForm = DefectInput.pick({
  title: true,
  description: true,
  severity: true,
  priority: true,
  expected: true,
  actual: true,
  testData: true,
}).extend({
  assigneeId: z.string().min(1, 'Choose who fixes it.'),
  testData: TestDataRows,
});
export type ReportForm = z.infer<typeof ReportForm>;

export function reportValues(
  test: RunTest,
  { n }: Source,
  actual: string,
  assigneeId: string,
): ReportForm {
  const step = test.testCase.steps.find((item) => item.n === n);
  return {
    title: actual ? firstSentence(actual) : '',
    description: actual ? firstSentence(actual) : '',
    severity: 'high',
    priority: 'medium',
    assigneeId,
    expected: step ? capitalize(step.expected) : '',
    actual,
    testData: test.testCase.testData.map((item) => ({ ...item })),
  };
}

export function reportInput(
  test: RunTest,
  { n }: Source,
  values: ReportForm,
  environment: string,
  attachmentIds: string[],
): DefectInput {
  return {
    ...values,
    environment,
    testData: values.testData.map((item) => ({ ...item })),
    attachmentIds,
    steps: test.testCase.steps.filter((step) => step.n <= n).map((step) => step.action),
    source: { run: test.run.number, testCaseId: test.testCase.id, step: n },
  };
}
