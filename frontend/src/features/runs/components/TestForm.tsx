import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { FormProvider } from 'react-hook-form';
import { useNavigate } from 'react-router';

import { ChainStrip, statuses } from '@/components/domain';
import { FormError, useToast } from '@/components/ui';
import { defectsQuery } from '@/features/defects';
import { useApiForm } from '@/hooks';
import { paths } from '@/lib';
import { outcome, ResultInput, type RunTest } from '@/types';

import { saveResult } from '../api';
import { chain } from '../story';
import { reasons, sentence } from '../words';
import { ResultActions } from './ResultActions';
import { ResultPanel } from './ResultPanel';
import { StepList } from './StepList';
import { TestSide } from './TestSide';

type Props = {
  projectId: string;
  test: RunTest;
  active: boolean;
};

const settled = new Set(['closed', 'invalid']);

function values(test: RunTest, fresh: boolean): ResultInput {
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

export function TestForm({ projectId, test, active }: Props) {
  const toast = useToast();
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const later = useRef(false);
  const [editing, setEditing] = useState(active && test.result === 'not-run');
  const [saved, setSaved] = useState(0);
  const { number } = test.run;
  const { id } = test.testCase;
  const defects = useQuery(defectsQuery(projectId));
  const open = (defects.data?.items ?? [])
    .filter((defect) => !settled.has(defect.status))
    .map(({ id: defectId, title, status }) => ({ id: defectId, title, status }));

  const { form, onSubmit, error, busy } = useApiForm({
    schema: ResultInput,
    defaultValues: values(test, false),
    submit: (input) => saveResult(projectId, number, id, input),
    onSuccess: async (result) => {
      form.reset(values(result, false));
      setEditing(false);
      toast(`${id} ${statuses[result.result].label.toLowerCase()}`);
      if (later.current) await navigate(paths.run(projectId, String(number)));
      else setSaved((count) => count + 1);
    },
  });

  useEffect(() => {
    if (saved) heading.current?.focus();
  }, [saved]);

  const steps = form.watch('steps');
  const blocked = form.watch('blocked');
  const result = editing ? outcome(steps) : test.result === 'not-run' ? null : test.result;
  const blocking =
    blocked?.defectId != null
      ? (open.find((defect) => defect.id === blocked.defectId) ??
        (test.blocked?.defect?.id === blocked.defectId ? test.blocked.defect : null))
      : null;
  const at = steps.find((step) => step.result === result)?.n ?? null;
  const defect = result === 'blocked' ? blocking : test.defect;
  const blockedNote = blocked?.reason
    ? [reasons[blocked.reason], blocking?.id, blocked.details].filter(Boolean).join(' · ')
    : undefined;

  function again() {
    later.current = false;
    form.reset(values(test, true));
    setEditing(true);
  }

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <ChainStrip
          label={`Where ${id} is in the workflow`}
          links={chain(test, { result, step: result === 'passed' ? null : at, defect })}
          className="rounded-panel border border-border bg-surface px-4 py-4 transition-theme tablet:px-6 tablet:py-5"
        />
        <FormError message={error} />
        <div className="grid items-start gap-5 desktop:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]">
          <div className="max-desktop:contents desktop:sticky desktop:top-20 desktop:col-start-2 desktop:row-start-1 desktop:flex desktop:flex-col desktop:gap-5">
            <TestSide test={test} editing={editing} />
            <ResultPanel
              className="max-desktop:order-3"
              headingRef={heading}
              result={result ?? 'not-run'}
              sentence={sentence({
                result,
                steps,
                blocked: blocked && { reason: blocked.reason, defect: blocking },
                defect,
              })}
              note={!active ? `Run ${String(number)} is closed.` : undefined}
              actions={
                <ResultActions
                  test={test}
                  editing={editing}
                  active={active}
                  blocked={result === 'blocked'}
                  busy={busy}
                  onLater={() => (later.current = true)}
                  onSave={() => (later.current = false)}
                  onAgain={again}
                />
              }
            />
          </div>
          <div className="rounded-panel border border-border bg-surface px-4 py-5 transition-theme max-desktop:order-2 tablet:px-6 desktop:col-start-1 desktop:row-start-1">
            <StepList
              steps={test.testCase.steps}
              editing={editing}
              defects={open}
              blockedNote={blockedNote}
            />
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
