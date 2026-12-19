import { api, fail } from './api';
import { inProject } from './rules';

// Guards aren't endpoints, so they stay out of the handler list API.md is checked against. Each one
// runs before the endpoint it matches and answers only to refuse.
export const guards = [
  api.guard('/projects/:projectId/:list/approve-all', (context) => {
    const { projectId } = inProject(context, 'approve');
    const project = context.db.projects.find((entry) => entry.id === projectId);
    if (project?.settings.rules.bulkApproval === false) {
      throw fail(
        403,
        'forbidden',
        'Bulk approval is turned off in Project settings. Approve each item on its own.',
      );
    }
  }),
];
