import { z } from 'zod';

import {
  DefectRef,
  Person,
  Priority,
  RequirementId,
  ReviewStatus,
  RunNumber,
  ScenarioId,
  TestCaseId,
  TestCaseRef,
  TestResult,
} from './common';
import { ScenarioType } from './scenario';
import { TestCaseType } from './testCase';

export const TraceDefect = DefectRef.extend({
  severity: Priority.nullable().optional(),
  priority: Priority.nullable().optional(),
  assignee: Person.nullable().optional(),
});
export type TraceDefect = z.infer<typeof TraceDefect>;

export const TraceTestCase = z.object({
  id: TestCaseId,
  title: z.string(),
  type: TestCaseType.optional(),
  priority: Priority.nullable().optional(),
  status: ReviewStatus,
  lastResult: TestResult,
  lastRun: z
    .object({
      number: RunNumber,
      name: z.string(),
      step: z.number().int().positive().nullable(),
      at: z.string().nullable().optional(),
      by: z.string().nullable().optional(),
      environment: z.string().nullable().optional(),
    })
    .nullable(),
  blockedBy: TraceDefect.nullable().optional(),
  defects: z.array(TraceDefect),
});
export type TraceTestCase = z.infer<typeof TraceTestCase>;

export const TraceScenario = z.object({
  id: ScenarioId,
  title: z.string(),
  status: ReviewStatus,
  type: ScenarioType.optional(),
  priority: Priority.nullable().optional(),
  testCases: z.array(TraceTestCase),
});
export type TraceScenario = z.infer<typeof TraceScenario>;

export const TraceRequirement = z.object({
  id: RequirementId,
  title: z.string(),
  text: z.string(),
  status: ReviewStatus.optional(),
  priority: Priority.nullable().optional(),
  category: z.string().nullable().optional(),
  source: z
    .object({
      file: z.string().nullable(),
      section: z.string().nullable(),
      page: z.number().int().positive().nullable(),
    })
    .optional(),
  scenarios: z.array(TraceScenario),
});
export type TraceRequirement = z.infer<typeof TraceRequirement>;

export const Trace = z.object({
  requirements: z.array(TraceRequirement),
  gaps: z.object({
    failedOrBlocked: z.array(
      TestCaseRef.extend({ result: TestResult, blockedBy: DefectRef.nullable() }),
    ),
    scenariosWithoutTests: z.array(z.object({ id: ScenarioId, title: z.string() })),
    notRun: z.array(TestCaseRef),
    pendingRequirements: z.number().int().nonnegative(),
  }),
});
export type Trace = z.infer<typeof Trace>;
