import { z } from 'zod';

import { PasswordInput } from '@/types';

export const PasswordForm = PasswordInput.extend({ confirm: z.string() }).refine(
  (value) => value.next === value.confirm,
  { path: ['confirm'], message: 'The two passwords don’t match. Type the new one again.' },
);
