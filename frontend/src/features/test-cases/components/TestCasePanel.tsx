import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { DecisionBar } from '@/components/domain';
import { Button, EmptyState, Skeleton, useToast } from '@/components/ui';
import { useCan } from '@/hooks';
import { HttpError, paths } from '@/lib';
import type { TestCase } from '@/types';

import { approve, reject, returnToReview, testCaseQuery } from '../api';
import { decidedBy } from '../story';
import { CaseDetails } from './CaseDetails';
import { CaseForm } from './CaseForm';
import { CaseHead } from './CaseHead';
import { RunActions } from './RunActions';
import { RunHistory } from './RunHistory';

type Props = {
  projectId: string;
  id: string;
  meId: string;
  canDecide: boolean;
  canManage: boolean;
  next: string | null;
  focus: boolean;
  onFocused: () => void;
  onDecided: (testCase: TestCase) => void;
  onSkip: () => void;
};

const frame =
  'flex flex-col tablet:min-h-160 overflow-clip rounded-panel border border-border bg-surface outline-none transition-theme';

export function TestCasePanel({
  projectId,
  id,
  meId,
  canDecide,
  canManage,
  focus,
  onFocused,
  ...decide
}: Props) {
  const query = useQuery(testCaseQuery(projectId, id));
  const canEditDrafts = useCan('edit');
  const toast = useToast();
  const section = useRef<HTMLElement>(null);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const wasEditing = useRef(false);
  const editParam = params.has('edit');
  const testCase = query.data;
  const loaded = Boolean(testCase);

  useEffect(() => {
    if (wasEditing.current && !editParam) section.current?.focus();
    wasEditing.current = editParam;
  }, [editParam]);

  useEffect(() => {
    if (!focus || !loaded) return;
    section.current?.focus();
    onFocused();
  }, [focus, loaded, id, onFocused]);

  if (!testCase) {
    const missing = query.error instanceof HttpError && query.error.status === 404;
    return (
      <section aria-label={id} className={frame}>
        <div className="p-6">
          {query.isPending && <Skeleton lines={6} />}
          {missing && (
            <EmptyState title={`${id} doesn’t exist`}>
              It may have been removed. Pick another test case from the list.
            </EmptyState>
          )}
          {query.isError && !missing && (
            <p className="text-text-2">
              {`${id} couldn’t load. Check your connection, then try again.`}
            </p>
          )}
        </div>
      </section>
    );
  }

  const canReview = canDecide && (canManage || testCase.assignee?.id === meId);
  const canEdit = canEditDrafts && (testCase.status !== 'approved' || canManage);
  const editing = canEdit && editParam;
  const pending = testCase.status === 'pending-review';

  function edit(on: boolean) {
    const next = new URLSearchParams(params);
    if (!on) {
      next.delete('edit');
      setParams(next, { replace: true });
      return;
    }
    next.set('edit', '');
    void navigate(
      { pathname: paths.testCase(projectId, id), search: next.toString() },
      { replace: true },
    );
  }

  return (
    <section ref={section} tabIndex={-1} aria-label={testCase.id} className={frame}>
      <div
        key={`body-${testCase.id}`}
        className="flex flex-1 animate-settle flex-col gap-5 px-4 py-4 tablet:px-6 tablet:py-5 wide:pl-12"
      >
        <CaseHead testCase={testCase} meId={meId} editing={editing} />
        {editing ? (
          <CaseForm
            projectId={projectId}
            testCase={testCase}
            canPrioritize={canReview}
            onClose={() => edit(false)}
            onSaved={(saved) => {
              edit(false);
              toast(`${saved.id} saved`);
            }}
          />
        ) : (
          <>
            <CaseDetails testCase={testCase} />
            <RunHistory projectId={projectId} testCase={testCase} />
          </>
        )}
      </div>
      {!editing && (
        <DecisionBar
          key={`decision-${testCase.id}`}
          id={testCase.id}
          noun="test case"
          status={testCase.status}
          decidedBy={decidedBy(testCase)}
          rejectionReason={testCase.rejectionReason}
          canDecide={canReview}
          canReturn={testCase.runs.length === 0}
          extra={
            <>
              {canEdit && (
                <Button
                  size="sm"
                  variant={pending ? 'secondary' : 'ghost'}
                  onClick={() => edit(true)}
                >
                  {pending ? 'Edit' : 'Edit test case'}
                </Button>
              )}
              <RunActions projectId={projectId} testCase={testCase} />
            </>
          }
          approve={() => approve(projectId, testCase.id)}
          reject={(reason) => reject(projectId, testCase.id, reason)}
          returnToReview={() => returnToReview(projectId, testCase.id)}
          {...decide}
        />
      )}
    </section>
  );
}
