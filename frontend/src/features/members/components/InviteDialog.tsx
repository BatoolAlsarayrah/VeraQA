import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, Dialog, Field, FormError, Input, Select } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { roleLabels } from '@/lib';
import { type InviteCandidate,InviteRole } from '@/types';

import { invite, inviteCandidatesQuery } from '../api';
import { roleHints, roles } from '../roles';
import { InviteForm } from '../types';

type Props = {
  projectId: string;
  open: boolean;
  onClose: () => void;
  onSent: (emails: string[]) => void;
  cancelLabel?: string;
};

export function InviteDialog({ projectId, open, onClose, onSent, cancelLabel = 'Cancel' }: Props) {
  const candidates = useQuery({ ...inviteCandidatesQuery(projectId), enabled: open });
  const [search, setSearch] = useState('');
  const { form, onSubmit, error, busy } = useApiForm({
    schema: InviteForm,
    defaultValues: { emails: '', role: 'qa-engineer' },
    submit: async (values) => {
      await invite(projectId, values);
      return values.emails;
    },
    onSuccess: (emails) => {
      form.reset();
      setSearch('');
      onSent(emails);
    },
  });
  const { errors } = form.formState;
  const role = InviteRole.safeParse(form.watch('role')).data ?? 'qa-engineer';
  const emailText = form.watch('emails');
  const enteredEmails = emailText
    .split(/[,;\s]+/)
    .filter(Boolean)
    .map((email) => email.toLowerCase());
  const visible = (candidates.data ?? []).filter((candidate) =>
    `${candidate.name} ${candidate.email}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const selectedAccounts = (candidates.data ?? []).filter((candidate) =>
    enteredEmails.includes(candidate.email.toLowerCase()),
  );

  function toggleCandidate(candidate: InviteCandidate, checked: boolean) {
    const emails = emailText.split(/[,;\s]+/).filter(Boolean);
    const next = checked
      ? [...emails, candidate.email]
      : emails.filter((email) => email.toLowerCase() !== candidate.email.toLowerCase());
    form.setValue('emails', [...new Set(next.map((email) => email.toLowerCase()))].join(', '), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  function toggleVisible() {
    const allSelected =
      visible.length > 0 &&
      visible.every((candidate) => enteredEmails.includes(candidate.email.toLowerCase()));
    const visibleEmails = new Set(visible.map((candidate) => candidate.email.toLowerCase()));
    const next = allSelected
      ? enteredEmails.filter((email) => !visibleEmails.has(email))
      : [
          ...enteredEmails,
          ...visible
            .filter((candidate) => !enteredEmails.includes(candidate.email.toLowerCase()))
            .map((candidate) => candidate.email.toLowerCase()),
        ];
    form.setValue('emails', [...new Set(next)].join(', '), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  const allVisibleSelected =
    visible.length > 0 &&
    visible.every((candidate) => enteredEmails.includes(candidate.email.toLowerCase()));

  return (
    <Dialog open={open} onClose={onClose} title="Invite people" size="sm">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={error} />
        <Field
          label="Email addresses"
          error={errors.emails?.message}
          help="Paste several addresses separated by commas, or select registered VeraQA accounts below."
        >
          <Input
            type="text"
            inputMode="email"
            autoComplete="off"
            spellCheck={false}
            placeholder="name@company.com, another@company.com"
            {...form.register('emails')}
          />
        </Field>

        <section
          aria-labelledby="registered-accounts-title"
          className="flex flex-col gap-2 rounded-inner border border-border bg-canvas p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 id="registered-accounts-title" className="text-label text-text">
                VeraQA accounts
              </h3>
              <p className="text-caption text-text-2">
                Select multiple people. New accounts appear automatically.
              </p>
            </div>
            <span className="text-caption text-text-2">
              {String(selectedAccounts.length)} selected
            </span>
          </div>

          <Input
            type="search"
            aria-label="Search VeraQA accounts"
            placeholder="Search by name or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {visible.length > 0 && (
            <Button type="button" variant="ghost" className="self-start" onClick={toggleVisible}>
              {allVisibleSelected ? 'Clear shown' : 'Select all shown'}
            </Button>
          )}

          {candidates.isPending ? (
            <p role="status" className="text-body-sm text-text-2">
              Loading registered accounts…
            </p>
          ) : candidates.isError ? (
            <p role="status" className="text-body-sm text-warn">
              VeraQA accounts couldn’t load. You can still invite people by email.
            </p>
          ) : visible.length === 0 ? (
            <p className="text-body-sm text-text-2">
              {search ? 'No accounts match your search.' : 'No other registered accounts to invite yet.'}
            </p>
          ) : (
            <ul
              aria-label="Registered VeraQA accounts"
              className="max-h-52 overflow-y-auto rounded-inner border border-border bg-surface"
            >
              {visible.map((candidate) => {
                const checked = enteredEmails.includes(candidate.email.toLowerCase());
                return (
                  <li key={candidate.id} className="border-b border-border last:border-b-0">
                    <div className={`flex items-center gap-3 px-3 py-2.5 ${checked ? 'bg-canvas' : ''}`}>
                      <input
                        id={`invite-candidate-${candidate.id}`}
                        type="checkbox"
                        className="size-4 shrink-0 accent-primary-fill"
                        checked={checked}
                        onChange={(event) => toggleCandidate(candidate, event.target.checked)}
                      />
                      <label htmlFor={`invite-candidate-${candidate.id}`} className="min-w-0 flex-1 cursor-pointer">
                        <span className="block truncate text-body-sm font-semibold text-text">
                          {candidate.name}
                        </span>
                        <span className="block truncate text-caption text-text-2">
                          {candidate.email}
                        </span>
                      </label>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Field
          label="Role"
          help={`${roleHints[role]} This role applies to everyone selected in this batch.`}
        >
          <Select {...form.register('role')}>
            {roles.map((value) => (
              <option key={value} value={value}>
                {roleLabels[value]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            Send invites
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
