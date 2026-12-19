import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';

import { queryClient, sessionQuery } from '@/lib';

import { setFlags } from './api';
import { resetDb } from './db';
import { guards } from './guards';
import { handlers } from './handlers';

export const server = setupServer(...guards, ...handlers);

export function mockServer() {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
  beforeEach(() => {
    resetDb().signedIn = 'batool-hani';
    setFlags({
      instantJobs: true,
      slowNetwork: false,
      failNext: false,
      failJob: false,
      expiredLinks: false,
    });
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
}

export function signIn() {
  return queryClient.fetchQuery(sessionQuery);
}
