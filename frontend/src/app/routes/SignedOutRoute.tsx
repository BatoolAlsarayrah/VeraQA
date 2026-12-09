import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Navigate, Outlet, useSearchParams } from 'react-router';

import { forgetSession, returnTo, sessionQuery, signingOut } from '@/lib';

export function SignedOutRoute() {
  const session = useQuery(sessionQuery);
  const [params] = useSearchParams();
  const leaving = signingOut();

  // Sign-out forgets the session only once the signed-in pages are gone. Any earlier, they fetch
  // the session again and throw its 401.
  useEffect(() => {
    if (leaving) forgetSession();
  }, [leaving]);

  if (session.data && !leaving) return <Navigate to={returnTo(params.get('from'))} replace />;
  return <Outlet />;
}
