import { useLocation } from 'react-router';

// After a save that opens another page, its title takes focus, so keyboard and screen reader
// users start from the top of what just opened.
export const saved = { state: { saved: true } };

export function useArrived() {
  const { state, key } = useLocation() as { state: { saved?: boolean } | null; key: string };
  return state?.saved ? key : undefined;
}
