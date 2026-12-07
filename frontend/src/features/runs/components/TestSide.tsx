import { useFormContext } from 'react-hook-form';

import { TestDataList } from '@/components/domain';
import { Field, Panel, Select } from '@/components/ui';
import type { ResultInput, RunTest } from '@/types';

import { Evidence } from './Evidence';

type Props = {
  projectId: string;
  test: RunTest;
  editing: boolean;
  active: boolean;
};

export function TestSide({ projectId, test, editing, active }: Props) {
  const { register, formState } = useFormContext<ResultInput>();
  const { precondition, testData } = test.testCase;
  const environments = test.environments.includes(test.run.environment)
    ? test.environments
    : [test.run.environment, ...test.environments];

  return (
    <Panel className="flex flex-col gap-5">
      {editing ? (
        <Field label="Environment" error={formState.errors.environment?.message}>
          <Select {...register('environment')}>
            {environments.map((environment) => (
              <option key={environment}>{environment}</option>
            ))}
          </Select>
        </Field>
      ) : (
        <section className="flex flex-col gap-1">
          <h3 className="text-body-strong text-text">Environment</h3>
          <p className="text-body text-text-2">{test.environment ?? test.run.environment}</p>
        </section>
      )}
      <Evidence projectId={projectId} test={test} active={active} />
      {precondition && (
        <section className="flex flex-col gap-1">
          <h3 className="text-body-strong text-text">Precondition</h3>
          <p className="text-body text-text-2">{precondition}</p>
        </section>
      )}
      {testData.length > 0 && <TestDataList items={testData} />}
    </Panel>
  );
}
