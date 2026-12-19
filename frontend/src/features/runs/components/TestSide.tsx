import { useFormContext } from 'react-hook-form';

import { TestDataList } from '@/components/domain';
import { Field, Panel, Select } from '@/components/ui';
import type { ResultInput, RunTest } from '@/types';

type Props = {
  test: RunTest;
  editing: boolean;
};

export function TestSide({ test, editing }: Props) {
  const { register, formState } = useFormContext<ResultInput>();
  const { precondition, testData } = test.testCase;
  // A run or test keeps the environment it used even after Project settings removes it.
  const kept = [test.environment, test.run.environment].filter(
    (environment): environment is string =>
      environment !== null && !test.environments.includes(environment),
  );
  const environments = [...new Set([...kept, ...test.environments])];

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
