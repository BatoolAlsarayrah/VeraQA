import type { TestCase } from '@/types';

type Props = {
  testCase: TestCase;
};

const heading = 'text-body-strong text-text';

export function CaseDetails({ testCase }: Props) {
  const { precondition, testData, steps } = testCase;

  return (
    <>
      {precondition && (
        <section className="flex flex-col gap-1">
          <h3 className={heading}>Precondition</h3>
          <p className="text-body text-text-2">{precondition}</p>
        </section>
      )}
      {testData.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className={heading}>Test data</h3>
          <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-body-sm tablet:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
            {testData.map((item) => (
              <div key={item.label} className="col-span-full grid grid-cols-subgrid">
                <dt className="text-text-2">{item.label}</dt>
                <dd className="font-medium break-words text-text">{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section className="flex flex-col">
        <h3 className={`${heading} border-b border-border pb-2`}>Steps and expected results</h3>
        <ol>
          {steps.map((step) => (
            <li
              key={step.n}
              className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3.5 border-b border-border py-4 last:border-b-0"
            >
              <span
                aria-hidden="true"
                className="grid size-7 place-items-center rounded-full bg-subtle text-body-sm font-semibold text-text-2 tabular-nums transition-theme"
              >
                {step.n}
              </span>
              <div className="min-w-0 text-body text-text">
                <span className="sr-only">{`Step ${String(step.n)}: `}</span>
                {step.action}
                <p className="text-body-sm text-text-2">
                  <span className="font-semibold text-text">Expected:</span> {step.expected}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
