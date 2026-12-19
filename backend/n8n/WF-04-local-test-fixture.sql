-- Optional local-only fixture for exercising WF-04 against the bundled Docker seed.
-- Adds one approved scenario only when the sample project/requirement exist and SC-003 is absent.
INSERT INTO scenarios (
    project_id,
    requirement_id,
    public_id,
    title,
    description,
    precondition,
    type,
    status,
    origin,
    test_data
)
SELECT
    p.id,
    r.id,
    'SC-003',
    'WF-04 local integration test scenario',
    'Verify that a registered user can request a password reset using the email address associated with the account.',
    'A registered user account exists and the user can access the password reset page.',
    'positive',
    'approved',
    'ai',
    JSON_ARRAY(JSON_OBJECT('label', 'Email', 'value', 'qa-wf04@example.com'))
FROM projects p
JOIN specifications r
  ON r.project_id = p.id
 AND r.public_id = 'REQ-001'
 AND r.status = 'approved'
WHERE p.name = 'Test Project'
  AND NOT EXISTS (
      SELECT 1
      FROM scenarios s
      WHERE s.project_id = p.id
        AND s.public_id = 'SC-003'
  );
