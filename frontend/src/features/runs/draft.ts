import { z } from 'zod';

import { onForgetSession } from '@/lib';
import { BlockedReason, DefectId, ordered, type ResultInput, TestResult } from '@/types';

// Step results survive a reload or a wrong turn until they're saved, but never pass to whoever
// signs in next on this browser.
const KEY = 'veraqa-results';

const Draft = z.object({
  environment: z.string(),
  steps: z.array(z.object({ n: z.number(), result: TestResult, actual: z.string().nullable() })),
  blocked: z
    .object({
      reason: BlockedReason.or(z.literal('')),
      details: z.string(),
      defectId: DefectId.nullable(),
    })
    .nullable(),
});

const Drafts = z.record(z.string(), Draft);

const key = (projectId: string, run: number, testCaseId: string) =>
  `${projectId}/${String(run)}/${testCaseId}`;

function read() {
  try {
    const parsed = Drafts.safeParse(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

function write(drafts: z.infer<typeof Drafts>) {
  try {
    if (Object.keys(drafts).length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(drafts));
  } catch {
    // Storage can be blocked; the results then live only until the page closes.
  }
}

onForgetSession(() => write({}));

export function readDraft(projectId: string, run: number, testCaseId: string, steps: number) {
  const draft = read()[key(projectId, run, testCaseId)];
  if (draft?.steps.length !== steps) return null;
  // A draft saved before steps had to run in order keeps only the steps up to where the test ended.
  const kept = ordered(draft.steps);
  const blocked = kept.some((step) => step.result === 'blocked') ? draft.blocked : null;
  return { ...draft, steps: kept, blocked } as ResultInput;
}

export function saveDraft(projectId: string, run: number, testCaseId: string, input: ResultInput) {
  write({ ...read(), [key(projectId, run, testCaseId)]: input });
}

export function clearDraft(projectId: string, run: number, testCaseId: string) {
  const { [key(projectId, run, testCaseId)]: _gone, ...rest } = read();
  write(rest);
}
