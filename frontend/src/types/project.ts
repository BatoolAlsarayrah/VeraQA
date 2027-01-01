import { z } from 'zod';

import { Day, Person, PersonId, ProjectId, Timestamp } from './common';
import { Role } from './session';

export const Stage = z.enum([
  'getting-started',
  'reviewing-requirements',
  'designing-tests',
  'running-tests',
  'fixing-defects',
  'closing-defects',
]);
export type Stage = z.infer<typeof Stage>;

export const Project = z.object({
  id: ProjectId,
  name: z.string().min(1),
  description: z.string(),
  role: Role,
  stage: Stage,
  solo: z.boolean(),
});
export type Project = z.infer<typeof Project>;

export const ProjectInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the project a name.')
    .max(80, 'Keep it under 80 characters.'),
  description: z.string().trim().max(240, 'Keep it under 240 characters.'),
  team: z.enum(['solo', 'team']),
});
export type ProjectInput = z.infer<typeof ProjectInput>;

export const Invitation = z.object({
  id: z.string().min(1),
  project: z.object({ id: ProjectId, name: z.string().min(1), description: z.string() }),
  role: Role,
  invitedBy: Person,
  at: Timestamp,
});
export type Invitation = z.infer<typeof Invitation>;

export const Counts = z.object({
  myWork: z.number().int().nonnegative(),
  pendingReview: z.number().int().nonnegative(),
  openDefects: z.number().int().nonnegative(),
});
export type Counts = z.infer<typeof Counts>;

export const Settings = z.object({
  name: z.string().min(1),
  description: z.string(),
  projectPrefix: z.string(),
  targetDate: Day.nullable(),
  prefixes: z.object({
    requirement: z.literal('REQ'),
    scenario: z.literal('SC'),
    testCase: z.literal('TC'),
    defect: z.literal('BUG'),
  }),
  environments: z.array(z.string().min(1)).min(1),
  rules: z.object({
    bulkApproval: z.boolean(),
    rejectReason: z.boolean(),
    engineersReportDefects: z.boolean(),
  }),
  ai: z.object({
    flagVague: z.boolean(),
    flagMissing: z.boolean(),
    flagContradictions: z.boolean(),
    suggestRewrites: z.boolean(),
  }),
  language: z.enum(['en', 'ar']),
  projectManager: Person,
  counts: z.object({
    requirements: z.number().int().nonnegative(),
    testCases: z.number().int().nonnegative(),
    runs: z.number().int().nonnegative(),
    defects: z.number().int().nonnegative(),
  }),
});
export type Settings = z.infer<typeof Settings>;

const Environment = z
  .string()
  .trim()
  .min(1, 'Name the environment.')
  .max(80, 'Keep it under 80 characters.');

function unique<T>(name: (item: T) => string, path: (index: number) => (string | number)[]) {
  return (items: T[], context: z.RefinementCtx) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      const key = name(item).trim().toLowerCase();
      if (seen.has(key)) {
        context.addIssue({
          code: 'custom',
          path: path(index),
          message: 'That environment is already in the list.',
        });
      }
      seen.add(key);
    });
  };
}

export const Environments = z
  .array(Environment)
  .min(1, 'Keep at least one environment.')
  .superRefine(
    unique(
      (item: string) => item,
      (index) => [index],
    ),
  );

// The form holds rows as objects, which is what useFieldArray needs.
export const EnvironmentsInput = z
  .object({
    environments: z
      .array(z.object({ name: Environment }))
      .min(1, 'Keep at least one environment.')
      .superRefine(
        unique(
          (item: { name: string }) => item.name,
          (index) => [index, 'name'],
        ),
      ),
  })
  .transform(({ environments }) => ({ environments: environments.map((item) => item.name) }));
export type EnvironmentsInput = z.input<typeof EnvironmentsInput>;

const ProjectPrefix = z
  .string()
  .trim()
  .toUpperCase()
  .refine((value) => value === '' || /^[A-Z][A-Z0-9]{1,11}$/.test(value), {
    message: 'Use 2–12 letters and numbers, starting with a letter.',
  });

export const DetailsInput = ProjectInput.pick({ name: true, description: true }).extend({
  targetDate: Day.nullable(),
  projectPrefix: ProjectPrefix,
});
export type DetailsInput = z.infer<typeof DetailsInput>;

// Each switch saves on its own, so rules and ai take any one of their keys. Asking for a reason
// when rejecting is always on (PRODUCT.md), so rejectReason can't be sent.
export const SettingsInput = Settings.omit({ prefixes: true, projectManager: true, counts: true })
  .extend({
    ...DetailsInput.shape,
    environments: Environments,
    rules: Settings.shape.rules.omit({ rejectReason: true }).partial(),
    ai: Settings.shape.ai.partial(),
  })
  .partial();
export type SettingsInput = z.infer<typeof SettingsInput>;

export const TransferInput = z.object({ memberId: PersonId });
export type TransferInput = z.infer<typeof TransferInput>;

export const DeleteProjectInput = z.object({ confirmName: z.string().min(1) });
export type DeleteProjectInput = z.infer<typeof DeleteProjectInput>;
