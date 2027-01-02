import { describe, expect, it } from 'vitest';

import { capabilitiesFor, homePath } from './permissions';

describe('capabilitiesFor', () => {
  it('gives the project manager every capability, so a solo project can finish a defect', () => {
    expect(capabilitiesFor('project-manager').sort()).toEqual(
      [
        'approve',
        'approve-all',
        'ai',
        'draft-defect',
        'edit',
        'fix',
        'manage',
        'owner',
        'report',
        'test',
        'trace',
        'upload',
        'workspace',
      ].sort(),
    );
  });

  it('gives the QA lead the same without the danger zone', () => {
    expect(capabilitiesFor('qa-lead')).not.toContain('owner');
    expect(capabilitiesFor('qa-lead').sort()).toEqual(
      [
        'approve',
        'approve-all',
        'ai',
        'draft-defect',
        'edit',
        'manage',
        'report',
        'test',
        'trace',
        'upload',
        'workspace',
      ].sort(),
    );
  });

  it('lets a QA engineer review assigned work, re-analyze requirements, and draft defects without broader AI or management access', () => {
    expect(capabilitiesFor('qa-engineer').sort()).toEqual(
      ['approve', 'draft-defect', 'edit', 'reanalyze', 'report', 'test', 'trace', 'workspace'].sort(),
    );
  });

  it('limits a developer to fixing their defects', () => {
    expect(capabilitiesFor('developer')).toEqual(['fix']);
  });

  it('takes Approve all from everyone when bulk approval is off', () => {
    const rules = { bulkApproval: false, engineersReportDefects: true };

    expect(capabilitiesFor('project-manager', rules)).not.toContain('approve-all');
    expect(capabilitiesFor('qa-lead', rules)).not.toContain('approve-all');
    expect(capabilitiesFor('qa-lead', rules)).toContain('approve');
  });

  it('takes reporting defects only from QA engineers when that rule is off', () => {
    const rules = { bulkApproval: true, engineersReportDefects: false };

    expect(capabilitiesFor('qa-engineer', rules)).not.toContain('report');
    expect(capabilitiesFor('qa-engineer', rules)).toContain('test');
    expect(capabilitiesFor('qa-lead', rules)).toContain('report');
    expect(capabilitiesFor('project-manager', rules)).toContain('report');
  });

  it('returns a copy the caller cannot use to change the table', () => {
    capabilitiesFor('developer').push('manage');

    expect(capabilitiesFor('developer')).toEqual(['fix']);
  });
});

describe('homePath', () => {
  it('opens the dashboard for anyone with the workspace', () => {
    expect(homePath('library-system', ['workspace'])).toBe('/projects/library-system/dashboard');
  });

  it('opens the defects list otherwise', () => {
    expect(homePath('payments-api', ['fix'])).toBe('/projects/payments-api/defects');
  });

  it('keeps the project id opaque', () => {
    expect(homePath('Payments API', ['fix'])).toBe('/projects/Payments%20API/defects');
  });
});
