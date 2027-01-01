import type { Params, UIMatch } from 'react-router';

import type { Stage } from '@/components/layout';
import type { Capability, JobKind } from '@/types';

type Can = (capability: Capability) => boolean;
export type Text = string | ((params: Params, can: Can) => string);

export type Handle = {
  title: Text;
  crumb?: Text;
  can?: Capability | Capability[];
  narrow?: boolean;
  stage?: Stage;
  back?: { label: Text; to: (params: Params) => string };
  inPage?: boolean;
  job?: JobKind;
};

function isHandle(value: unknown): value is Handle {
  return typeof value === 'object' && value !== null && 'title' in value;
}

export function deepestHandle(matches: UIMatch[]) {
  const match = matches.findLast((entry) => isHandle(entry.handle));
  return match ? { handle: match.handle as Handle, params: match.params } : null;
}

// A detail route shown inside its parent's page keeps the parent's key, so the page stays mounted.
export function pageKey(matches: UIMatch[]) {
  const page = matches.findLast((entry) => !(isHandle(entry.handle) && entry.handle.inPage));
  return page?.pathname ?? '';
}

export function resolve(text: Text, params: Params, can: Can) {
  return typeof text === 'function' ? text(params, can) : text;
}

export function page(title: Handle['title'], options: Omit<Handle, 'title'> = {}): Handle {
  return { title, ...options };
}
