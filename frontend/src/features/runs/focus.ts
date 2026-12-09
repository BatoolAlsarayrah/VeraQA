import { useEffect, useRef } from 'react';

// Reporting from a failed step removes its Report defect button, so once the dialog closes, focus
// goes back to that step's answer, or to the steps once the result is saved.
export function useStepFocus(open: boolean, editing: boolean, focusActual: (n: number) => void) {
  const step = useRef<number | null>(null);

  useEffect(() => {
    if (open || step.current === null) return;
    if (editing) focusActual(step.current);
    else document.getElementById('steps-title')?.focus();
    step.current = null;
  });

  return (n: number) => {
    step.current = n;
  };
}
