import { useEffect, useRef, useState } from 'react';

import { AiSuggestion } from '@/components/domain';
import { FormError } from '@/components/ui';
import { errorMessage } from '@/lib';

import { diff } from '../words';
import { RewriteEditor } from './RewriteEditor';

type Props = {
  text: string;
  rewrite: string;
  accepted?: boolean;
  onAccept?: (text?: string) => Promise<unknown>;
};

export function Rewrite({ text, rewrite, accepted = false, onAccept }: Props) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const cancelled = useRef(false);
  const changes = diff(text, rewrite);

  // Cancel removes the field that had focus, so focus goes back to Edit text, the last action.
  useEffect(() => {
    if (editing || !cancelled.current) return;
    cancelled.current = false;
    [...(wrapper.current?.querySelectorAll('button') ?? [])].at(-1)?.focus();
  }, [editing]);

  async function accept() {
    setError(null);
    try {
      await onAccept?.();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  return (
    <div ref={wrapper} className="flex flex-col gap-2">
      <FormError message={error} />
      <AiSuggestion
        accepted={accepted}
        onAccept={onAccept && (() => void accept())}
        onEdit={onAccept && (() => setEditing(true))}
        editor={
          editing &&
          onAccept && (
            <RewriteEditor
              rewrite={rewrite}
              onAccept={(edited) => onAccept(edited)}
              onCancel={() => {
                cancelled.current = true;
                setEditing(false);
              }}
            />
          )
        }
      >
        {changes.map((piece, index) => {
          if (piece.change === 'removed') {
            return (
              <del key={index}>
                <span className="sr-only">Remove: </span>
                {piece.text}
              </del>
            );
          }
          if (piece.change === 'added') {
            return (
              <ins key={index}>
                <span className="sr-only">Add: </span>
                {piece.text}
              </ins>
            );
          }
          return <span key={index}>{piece.text}</span>;
        })}
      </AiSuggestion>
    </div>
  );
}
