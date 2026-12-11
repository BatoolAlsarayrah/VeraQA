import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { ContractError, request } from '@/lib';
import { mockServer, server } from '@/mocks/server';

import { Requirement } from './requirement';
import { Scenario } from './scenario';
import { TestCase } from './testCase';

mockServer();

const P = '/projects/e-commerce-portal-v2';

async function asPerson<T extends z.ZodType>(path: string, schema: T) {
  const real = await request(path, z.record(z.string(), z.unknown()));
  server.use(http.get(`*/api${path}`, () => HttpResponse.json({ ...real, origin: 'person' })));
  return request(path, schema);
}

describe('origin', () => {
  it('is always ai for scenarios and test cases, so person is a contract error', async () => {
    await expect(request(`${P}/scenarios/SC-007`, Scenario)).resolves.toMatchObject({
      origin: 'ai',
    });
    await expect(asPerson(`${P}/scenarios/SC-007`, Scenario)).rejects.toMatchObject({
      name: 'ContractError',
      field: 'origin',
    });
    await expect(asPerson(`${P}/test-cases/TC-031`, TestCase)).rejects.toBeInstanceOf(
      ContractError,
    );
  });

  it('can still be person for a typed-in requirement', async () => {
    const requirement = await asPerson(`${P}/requirements/REQ-014`, Requirement);
    expect(requirement.origin).toBe('person');
  });
});
