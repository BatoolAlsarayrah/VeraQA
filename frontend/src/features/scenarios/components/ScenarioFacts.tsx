import { Link } from 'react-router';

import { Panel } from '@/components/ui';
import { counted, paths } from '@/lib';
import type { Scenario } from '@/types';

import { caseLine, origin } from '../story';

const priorities = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-label text-text">{label}</dt>
      <dd dir="auto" className="text-body whitespace-pre-line text-text">
        {children}
      </dd>
    </div>
  );
}

export function ScenarioFacts({ projectId, scenario }: { projectId: string; scenario: Scenario }) {
  const { description, precondition, type, priority, testCases, testData, status } = scenario;

  return (
    <>
      <Panel title="Overview">
        <dl>
          <Fact label="What this scenario checks">{description || 'Not described yet.'}</Fact>
        </dl>
      </Panel>
      <Panel title="Details">
        <dl className="grid gap-x-8 gap-y-5 tablet:grid-cols-2">
          <Fact label="Precondition">{precondition ?? 'None.'}</Fact>
          <Fact label="Where it came from">{origin(scenario)}</Fact>
          <div className="grid grid-cols-[minmax(6rem,auto)_minmax(0,1fr)] gap-x-8 gap-y-1.5 text-body tablet:col-span-2">
            <dt className="text-text-2">Type</dt>
            <dd className="font-medium text-text">
              {type === 'negative' ? 'Negative' : 'Positive'}
            </dd>
            <dt className="text-text-2">Priority</dt>
            <dd className="font-medium text-text">{priority ? priorities[priority] : 'Not set'}</dd>
            <dt className="text-text-2">Test cases</dt>
            <dd className="font-medium text-text">
              {testCases.length ? counted(testCases.length, 'test case') : 'None yet'}
            </dd>
          </div>
        </dl>
      </Panel>
      {testData.length > 0 && (
        <Panel title="Test data">
          <dl className="grid grid-cols-[minmax(6rem,auto)_minmax(0,1fr)] gap-x-8 gap-y-1.5 text-body">
            {testData.map((item) => (
              <div key={item.label} className="contents">
                <dt dir="auto" className="text-text-2">
                  {item.label}
                </dt>
                <dd dir="auto" className="break-words text-text">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      )}
      <Panel title="Test cases">
        {testCases.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {testCases.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-0.5">
                <Link
                  to={paths.testCase(projectId, entry.id)}
                  className="self-start text-body text-text no-underline hover:underline"
                >
                  <span className="mr-2 text-id font-semibold">{entry.id}</span>
                  <span dir="auto">{entry.title}</span>
                </Link>
                <span dir="auto" className="text-caption text-text-3">
                  {caseLine(entry)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col gap-0.5">
            <p className="text-body-strong text-text">No test cases yet</p>
            <p className="text-caption text-text-3">
              {status === 'approved'
                ? 'Generate them from the approved scenarios on Test scenarios.'
                : 'Test cases can be drafted once this scenario is approved.'}
            </p>
          </div>
        )}
      </Panel>
    </>
  );
}
