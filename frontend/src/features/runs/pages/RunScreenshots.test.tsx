import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';
import { nodeUploads } from '@/test/uploads';
import { EvidenceFile } from '@/types';

mockServer();

const ECOM = 'e-commerce-portal-v2';

function visit(run: number, testCaseId: string) {
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${ECOM}/runs/${String(run)}/${testCaseId}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
}

type User = ReturnType<typeof userEvent.setup>;

const image = (name: string, size = 2048, type = 'image/png') =>
  new File(['x'.repeat(size)], name, { type });

async function openReport(user: User) {
  const group = await screen.findByRole('group', { name: 'Result of step 1' });
  await user.click(within(group).getByRole('button', { name: 'Fail' }));
  await user.type(screen.getByLabelText('What actually happened?'), 'The form never appears.');
  await user.click(screen.getByRole('button', { name: 'Report defect' }));
  return screen.findByRole('dialog', { name: 'Report defect' });
}

describe('Evidence on Report defect', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('leaves evidence out of Run a test', async () => {
    visit(12, 'TC-031');

    await screen.findByRole('heading', { name: 'Environment' });
    expect(screen.queryByRole('button', { name: /screenshot/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Evidence' })).not.toBeInTheDocument();
  });

  it('uploads image and video evidence on attach and links the kept ones to the defect', async () => {
    await nodeUploads();
    const user = userEvent.setup();
    visit(12, 'TC-032');

    const form = await openReport(user);
    await user.upload(within(form).getByLabelText('Evidence file'), [
      image('TC-032-step-1.png'),
      image('extra.jpg', 512, 'image/jpeg'),
      new File(['video'], 'walkthrough.mp4', { type: 'video/mp4' }),
    ]);
    const list = within(form).getByRole('list', { name: 'Evidence on the defect' });
    await waitFor(() => expect(within(list).queryByText(/uploading/)).not.toBeInTheDocument());
    expect(getDb().uploads.map((upload) => upload.attachment.name)).toEqual([
      'TC-032-step-1.png',
      'extra.jpg',
      'walkthrough.mp4',
    ]);

    await user.click(within(list).getByRole('button', { name: 'Remove extra.jpg' }));
    expect(within(list).queryByText('extra.jpg')).not.toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Attach more evidence' })).toHaveFocus();
    await user.click(within(form).getByRole('button', { name: 'Report defect' }));

    await screen.findByText(/^BUG-\d+ reported\./);
    expect(
      getDb()
        .defects.at(-1)
        ?.evidence.map((file) => file.name),
    ).toEqual(['TC-032-step-1.png', 'walkthrough.mp4']);
  });

  it('accepts only PNG/JPG/MP4/WebM within their size limits', async () => {
    const user = userEvent.setup({ applyAccept: false });
    visit(12, 'TC-032');

    const form = await openReport(user);
    await user.upload(
      within(form).getByLabelText('Evidence file'),
      new File(['x'], 'notes.pdf', { type: 'application/pdf' }),
    );
    expect(
      await within(form).findByText('notes.pdf: Use a PNG, JPG, MP4, or WebM file.'),
    ).toHaveAttribute('role', 'alert');

    await user.upload(
      within(form).getByLabelText('Evidence file'),
      image('huge.png', 10 * 1024 * 1024 + 1),
    );
    expect(
      await within(form).findByText('huge.png: Use an image of 10 MB or less.'),
    ).toHaveAttribute('role', 'alert');

    expect(EvidenceFile.safeParse({ name: 'huge.mp4', size: 50 * 1024 * 1024 + 1 }).success).toBe(
      false,
    );
    expect(getDb().uploads).toEqual([]);
  });
});
