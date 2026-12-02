import { useState } from 'react';

import { cn } from '@/lib';

type Props = {
  value: number;
  className?: string;
};

export function Tick({ value, className }: Props) {
  const [first] = useState(value);

  return (
    <span
      key={value}
      className={cn('inline-block tabular-nums', value !== first && 'animate-tick', className)}
    >
      {value}
    </span>
  );
}
