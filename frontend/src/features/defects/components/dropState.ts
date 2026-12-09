import type { Drop } from '../board';

export const dropClass: Record<Drop['state'], string> = {
  idle: '',
  valid: 'bg-sel outline-1 outline-sel-border',
  over: 'bg-sel outline-2 outline-primary',
  refused: 'opacity-55',
};
