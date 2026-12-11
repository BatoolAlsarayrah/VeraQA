import { useLocation } from 'react-router';

import { backFor } from '@/lib';

export function useBack(fallback: { to: string; label: string }) {
  return backFor(fallback, useLocation());
}
