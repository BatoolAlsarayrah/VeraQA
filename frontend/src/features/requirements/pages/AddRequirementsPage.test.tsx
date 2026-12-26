import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { request, setCurrentProject } from '@/lib';
import { setFlags } from '@/mocks/api';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';
import { nodeUploads } from '@/test/uploads';
import { JobStart } from '@/types';

mockServer();

function visit(projectId = 'e-commerce-portal-v2') {
  setCurrentProject(projectId);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${projectId}/requirements/new`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup({ applyAccept: false }) };
}

const file = (name: string, size = 2000) => new File(['x'.repeat(size)], name);
const analyze = () => screen.getByRole('button', { name: /^Analyze/ });

describe('Add requirements', () => {
  it('lists the chosen files, checks each one, and lets one go', async () => {
    const { user } = visit();

    await user.upload(await screen.findByLabelText('SRS files'), [
      file('SRS_v2.pdf', 1_258_291),
      file('NFR_addendum.docx', 245_760),
      file('scan.png'),
    ]);

    const list = screen.getByRole('list', { name: 'Files to analyze' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['PDFSRS_v2.pdf1.2 MBRemove', 'DOCNFR_addendum.docx240 KBRemove']);
    expect(screen.getByText('scan.png: Use a PDF, DOCX or TXT file.')).toBeInTheDocument();
    expect(analyze()).toHaveTextContent('Analyze 2 files with AI');

    await user.click(screen.getByRole('button', { name: 'Remove NFR_addendum.docx' }));
    expect(analyze()).toHaveTextContent('Analyze with AI');
    expect(screen.getByRole('button', { name: 'Add another file' })).toBeInTheDocument();
  });

  it('asks for a file before analyzing', async () => {
    const { user } = visit();

    await user.click(await screen.findByRole('button', { name: 'Analyze with AI' }));

    expect(
      screen.getByText('Choose a file first, or switch to Write them in.'),
    ).toBeInTheDocument();
  });

  it('starts an analysis of typed requirements and opens it', async () => {
    const { user, router } = visit();

    await user.click(await screen.findByRole('tab', { name: 'Write them in' }));
    await user.click(analyze());
    expect(screen.getByLabelText('Requirements, one per line')).toHaveAccessibleDescription(
      /Write at least one requirement, one per line\./,
    );

    await user.type(
      screen.getByLabelText('Requirements, one per line'),
      'The system shall export orders as CSV.{enter}The cart shall keep items for 30 days.',
    );
    await user.click(analyze());

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/projects/e-commerce-portal-v2/requirements/analysis',
      ),
    );
    expect(getDb().jobs.at(-1)).toMatchObject({ kind: 'analysis', files: [] });
  });

  it('says when an analysis is already running, and links to it', async () => {
    setFlags({ instantJobs: false });
    await request('/projects/e-commerce-portal-v2/requirements/typed', JobStart, {
      method: 'POST',
      body: { text: 'First batch.' },
    });
    const { user } = visit();

    await user.click(await screen.findByRole('tab', { name: 'Write them in' }));
    await user.type(screen.getByLabelText('Requirements, one per line'), 'Second batch.');
    await user.click(analyze());

    expect(
      await screen.findByText(
        'An analysis is already running in this project. Wait for it to finish, then add more.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the running analysis' })).toHaveAttribute(
      'href',
      '/projects/e-commerce-portal-v2/requirements/analysis',
    );
  });

  it('uploads multiple files together and opens the analysis', async () => {
    await nodeUploads();
    const { user, router } = visit();

    await user.upload(await screen.findByLabelText('SRS files'), [
      file('SRS_v2.pdf'),
      file('NFR_addendum.docx'),
    ]);
    await user.click(analyze());

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/projects/e-commerce-portal-v2/requirements/analysis',
      ),
    );
    expect(getDb().jobs.at(-1)).toMatchObject({
      kind: 'analysis',
      files: ['SRS_v2.pdf', 'NFR_addendum.docx'],
    });
  });

  it('is only for people who can add requirements', async () => {
    const { router } = visit('clinic-booking-app');

    await waitFor(() => expect(router.state.location.pathname).not.toMatch(/requirements\/new$/));
  });
});
