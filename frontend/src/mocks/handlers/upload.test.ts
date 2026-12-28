// @vitest-environment node
// jsdom swaps in its own FormData and File, which Node's fetch can't send, so uploads are tested in Node.
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { request } from '@/lib';
import { Attachment, Defect, Job, JobStart, list, RequirementSummary } from '@/types';

import { getDb } from '../db';
import { mockServer } from '../server';

mockServer();

beforeAll(() => {
  vi.stubEnv('VITE_API_BASE_URL', 'http://localhost');
});

function upload(projectId: string, files: [name: string, size: number][]) {
  const form = new FormData();
  for (const [name, size] of files) form.append('files[]', new File(['x'.repeat(size)], name));
  return request(`/projects/${projectId}/srs`, JobStart, { method: 'POST', form });
}

describe('SRS upload', () => {
  it('analyzes the files together and keeps them as AI drafts', async () => {
    const { jobId } = await upload('e-commerce-portal-v2', [
      ['SRS_v3.pdf', 140_000],
      ['Glossary.txt', 12_000],
    ]);
    const job = await request(`/jobs/${jobId}`, Job);

    expect(job.kind === 'analysis' && job.files).toEqual(['SRS_v3.pdf', 'Glossary.txt']);
    expect(job.steps[0]).toMatchObject({ label: 'Reading 2 files', status: 'done' });
    const pending = await request(
      '/projects/e-commerce-portal-v2/requirements',
      list(RequirementSummary),
      { query: { status: 'pending-review' } },
    );
    expect(pending.items).toHaveLength(11);
    expect(getDb().files.filter((file) => file.name === 'SRS_v3.pdf')).toHaveLength(1);
  });

  it('refuses a file that isn’t PDF, DOCX or TXT, or is over 10 MB', async () => {
    await expect(upload('e-commerce-portal-v2', [['scan.png', 100]])).rejects.toMatchObject({
      status: 422,
      fields: { files: 'scan.png: Use a PDF, DOCX or TXT file.' },
    });
    await expect(
      upload('e-commerce-portal-v2', [['huge.pdf', 10 * 1024 * 1024 + 1]]),
    ).rejects.toMatchObject({
      status: 422,
      fields: { files: 'huge.pdf: Use a file of 10 MB or less.' },
    });
  });

  it('needs a file', async () => {
    await expect(upload('e-commerce-portal-v2', [])).rejects.toMatchObject({
      status: 422,
      fields: { files: 'Choose a file first, or type the requirements in.' },
    });
  });

  it('is only for people who can add requirements', async () => {
    await expect(upload('clinic-booking-app', [['SRS.pdf', 100]])).rejects.toMatchObject({
      status: 403,
    });
    await expect(upload('library-system', [['SRS.pdf', 100]])).resolves.toHaveProperty('jobId');
  });
});

describe('evidence for a defect report', () => {
  const ECOM = '/projects/e-commerce-portal-v2';

  function attach(name: string, size: number, type: string, projectId = ECOM) {
    const form = new FormData();
    form.append('file', new File(['x'.repeat(size)], name, { type }));
    return request(`${projectId}/attachments`, Attachment, { method: 'POST', form });
  }

  const report = (attachmentIds: string[]) =>
    request(`${ECOM}/defects`, Defect, {
      method: 'POST',
      body: {
        title: 'The cart count stays at 4',
        description: 'The cart count does not reset after signing in.',
        severity: 'high',
        priority: 'medium',
        assigneeId: 'qays-kaled',
        steps: ['Sign in.'],
        expected: 'The count resets.',
        actual: 'It stays at 4.',
        environment: 'Staging, Chrome 130',
        testData: [{ label: 'Email', value: 'sara@example.com' }],
        attachmentIds,
        source: { run: 12, testCaseId: 'TC-032', step: 1 },
      },
    });

  it('uploads image and video evidence and gives each a preview URL', async () => {
    const attachment = await attach('TC-032-step-2.jpg', 512, 'image/jpeg');
    const video = await attach('walkthrough.mp4', 2048, 'video/mp4');

    expect(attachment).toMatchObject({ name: 'TC-032-step-2.jpg', size: 512, type: 'image/jpeg' });
    expect(attachment.url).toEqual(expect.any(String));
    expect(video).toMatchObject({ name: 'walkthrough.mp4', size: 2048, type: 'video/mp4' });
    expect(video.url).toEqual(expect.any(String));
  });

  it('links the uploads to the defect, with the test data from the report', async () => {
    const kept = await attach('TC-032-step-2.png', 2048, 'image/png');
    await attach('dropped.png', 100, 'image/png');

    const defect = await report([kept.id]);

    expect(defect.evidence.map((file) => file.name)).toEqual(['TC-032-step-2.png']);
    expect(defect.testData).toEqual([{ label: 'Email', value: 'sara@example.com' }]);
    await expect(report([kept.id])).rejects.toMatchObject({
      status: 422,
      fields: {
        attachmentIds: 'A screenshot didn’t finish uploading. Remove it and attach it again.',
      },
    });
  });

  it('takes PNG/JPG images up to 10 MB and MP4/WebM videos up to 50 MB', async () => {
    await expect(attach('notes.pdf', 100, 'application/pdf')).rejects.toMatchObject({
      status: 422,
      fields: { file: 'Use a PNG, JPG, MP4, or WebM file.' },
    });
    await expect(attach('huge.png', 10 * 1024 * 1024 + 1, 'image/png')).rejects.toMatchObject({
      status: 422,
      fields: { file: 'Use an image of 10 MB or less.' },
    });
  });

  it('is only for people who can test', async () => {
    getDb().signedIn = 'qays-kaled';
    await expect(attach('a.png', 10, 'image/png')).rejects.toMatchObject({ status: 403 });
    getDb().signedIn = 'batool-hani';
  });
});
