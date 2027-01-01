import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { usePageTitle } from '@/hooks';
import { HttpError, paths } from '@/lib';

import { resetLinkQuery } from '../api';
import { NewPasswordForm } from '../components/NewPasswordForm';

export function ResetPasswordPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const link = useQuery(resetLinkQuery(token));
  const [state, setState] = useState<'open' | 'expired'>('open');
  const dead = link.error instanceof HttpError && link.error.status === 410;
  const expired = state === 'expired' || dead;
  usePageTitle(expired ? 'This link has expired' : null);

  if (expired) {
    return (
      <>
        <PageHeader
          title="This link has expired"
          lede="Reset links work for 1 hour and only once. Ask for a new one."
        />
        <LinkButton to={paths.forgotPassword} variant="primary" size="lg" className="w-full">
          Send a new link
        </LinkButton>
        <Link to={paths.signin} className="self-start text-body-sm">
          Back to sign in
        </Link>
      </>
    );
  }

  if (link.isPending) return null;

  return (
    <NewPasswordForm
      token={token}
      onChanged={() => {
        void navigate(paths.signin, {
          replace: true,
          state: { passwordReset: true },
        });
      }}
      onExpired={() => setState('expired')}
    />
  );
}
