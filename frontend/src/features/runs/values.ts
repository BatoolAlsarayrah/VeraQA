import type { ResultInput, RunTest } from '@/types';

export function values(test: RunTest, fresh: boolean): ResultInput {
  const recorded = !fresh && test.steps.length > 0;
  return {
    environment: test.environment ?? test.run.environment,
    steps: recorded
      ? test.steps
      : test.testCase.steps.map((step) => ({ n: step.n, result: 'not-run', actual: null })),
    blocked:
      recorded && test.blocked
        ? {
            reason: test.blocked.reason,
            details: test.blocked.details,
            defectId: test.blocked.defect?.id ?? null,
          }
        : null,
  };
}
