# VeraQA API (frontend contract)

This file lists every endpoint the VeraQA frontend calls: method, path, request, response, errors and the screen that uses it. It is kept in sync with each feature's `api.ts`, so the backend team can build against it.

The frontend never implements backend or AI logic. With `VITE_API_MODE=mock` it runs against an in-browser mock of these endpoints; with `VITE_API_MODE=live` it calls `VITE_API_BASE_URL` with no code changes.

The mock in `frontend/src/mocks/` implements every endpoint below, including the permission rules, the defect lifecycle and the AI jobs (with canned drafts). It's a working reference for how each endpoint should behave, and a test checks that this file and the mock list the same endpoints. Its demo accounts are listed in the [README](README.md#demo-accounts).

## Endpoints at a glance

**Core** endpoints are what the frontend needs for its main flows; build these first. **Later** endpoints can wait. Most are already called through the mock; the ones whose screen isn't built yet say so in their section. `{p}` is the `projectId`. The sections under [Endpoints](#endpoints) describe each one in full.

| Area             | Method and path                                             | Tag   |
| ---------------- | ----------------------------------------------------------- | ----- |
| Session          | `GET /session`                                              | Core  |
| Session          | `POST /auth/sign-in`                                        | Core  |
| Session          | `POST /auth/register`                                       | Core  |
| Session          | `POST /auth/forgot-password`                                | Core  |
| Session          | `GET /auth/reset-password/{token}`                          | Core  |
| Session          | `POST /auth/reset-password`                                 | Core  |
| Session          | `POST /auth/sign-out`                                       | Core  |
| Account          | `PATCH /account/profile`                                    | Core  |
| Account          | `PUT /account/avatar`                                       | Core  |
| Account          | `POST /account/password`                                    | Core  |
| Account          | `GET /account/notification-settings`                        | Core  |
| Account          | `PUT /account/notification-settings`                        | Core  |
| Projects         | `GET /projects`                                             | Core  |
| Projects         | `POST /projects`                                            | Core  |
| Project members  | `GET /projects/{p}/invite-candidates`                       | Core  |
| Projects         | `GET /projects/{p}/counts`                                  | Core  |
| Invitations      | `GET /invitations`                                          | Core  |
| Invitations      | `POST /invitations/{id}/accept`                             | Core  |
| Invitations      | `POST /invitations/{id}/decline`                            | Core  |
| Project settings | `GET /projects/{p}/settings`                                | Core  |
| Project settings | `PATCH /projects/{p}/settings`                              | Core  |
| Project settings | `POST /projects/{p}/transfer`                               | Core  |
| Project settings | `DELETE /projects/{p}`                                      | Core  |
| Members          | `GET /projects/{p}/members`                                 | Core  |
| Members          | `POST /projects/{p}/invitations`                            | Core  |
| Members          | `PATCH /projects/{p}/members/{memberId}`                    | Core  |
| Messages         | `GET /projects/{p}/messages`                                | Core  |
| Messages         | `POST /projects/{p}/messages`                               | Core  |
| Messages         | `GET /projects/{p}/direct-messages`                         | Core  |
| Messages         | `GET /projects/{p}/direct-messages/{userId}`                | Core  |
| Messages         | `POST /projects/{p}/direct-messages/{userId}`               | Core  |
| Presence         | `GET /projects/{p}/presence`                                | Core  |
| Presence         | `POST /projects/{p}/presence`                               | Core  |
| Account          | `GET /users/{userId}/avatar`                                | Core  |
| Notifications    | `GET /notifications`                                        | Core  |
| Notifications    | `POST /notifications/{id}/read`                             | Core  |
| Notifications    | `POST /notifications/read-all`                              | Core  |
| Requirements     | `GET /projects/{p}/requirements`                            | Core  |
| Requirements     | `GET /projects/{p}/requirements/{id}`                       | Core  |
| Requirements     | `POST /projects/{p}/srs`                                    | Core  |
| Requirements     | `POST /projects/{p}/requirements/typed`                     | Core  |
| Requirements     | `POST /projects/{p}/requirements/{id}/approve`              | Core  |
| Requirements     | `POST /projects/{p}/requirements/{id}/reject`               | Core  |
| Requirements     | `PATCH /projects/{p}/requirements/{id}`                     | Core  |
| Requirements     | `PATCH /projects/{p}/requirements/{id}/priority`            | Core  |
| Requirements     | `PATCH /projects/{p}/requirements/{id}/title`               | Core  |
| Requirements     | `POST /projects/{p}/requirements/{id}/accept-rewrite`       | Core  |
| Requirements     | `POST /projects/{p}/requirements/{id}/return-to-review`     | Core  |
| Requirements     | `POST /projects/{p}/requirements/approve-all`               | Core  |
| Requirements     | `POST /projects/{p}/requirements/{id}/findings/{n}/resolve` | Core  |
| Requirements     | `POST /projects/{p}/requirements/{id}/reanalyze`            | Core  |
| Jobs             | `GET /jobs/{jobId}`                                         | Core  |
| Jobs             | `GET /projects/{p}/jobs?active=true`                        | Core  |
| Jobs             | `POST /jobs/{jobId}/cancel`                                 | Later |
| Scenarios        | `GET /projects/{p}/scenarios`                               | Core  |
| Scenarios        | `GET /projects/{p}/scenarios/{id}`                          | Core  |
| Scenarios        | `PATCH /projects/{p}/scenarios/{id}`                        | Core  |
| Scenarios        | `POST /projects/{p}/scenarios/{id}/approve`                 | Core  |
| Scenarios        | `POST /projects/{p}/scenarios/{id}/reject`                  | Core  |
| Scenarios        | `POST /projects/{p}/scenarios/{id}/return-to-review`        | Core  |
| Scenarios        | `POST /projects/{p}/scenarios/generate`                     | Core  |
| Scenarios        | `POST /projects/{p}/scenarios/approve-all`                  | Core  |
| Scenarios        | `PATCH /projects/{p}/scenarios/{id}/priority`               | Core  |
| Test cases       | `GET /projects/{p}/test-cases`                              | Core  |
| Test cases       | `GET /projects/{p}/test-cases/{id}`                         | Core  |
| Test cases       | `PATCH /projects/{p}/test-cases/{id}`                       | Core  |
| Test cases       | `POST /projects/{p}/test-cases/{id}/approve`                | Core  |
| Test cases       | `POST /projects/{p}/test-cases/{id}/reject`                 | Core  |
| Test cases       | `POST /projects/{p}/test-cases/{id}/return-to-review`       | Core  |
| Test cases       | `POST /projects/{p}/test-cases/generate`                    | Core  |
| Test cases       | `PATCH /projects/{p}/test-cases/{id}/priority`              | Core  |
| Test cases       | `POST /projects/{p}/test-cases/approve-all`                 | Core  |
| Runs             | `GET /projects/{p}/runs`                                    | Core  |
| Runs             | `POST /projects/{p}/runs`                                   | Core  |
| Runs             | `GET /projects/{p}/runs/{run}`                              | Core  |
| Runs             | `POST /projects/{p}/runs/{run}/entries`                     | Core  |
| Runs             | `GET /projects/{p}/runs/{run}/tests/{tc}`                   | Core  |
| Runs             | `PUT /projects/{p}/runs/{run}/tests/{tc}/result`            | Core  |
| Runs             | `PATCH /projects/{p}/runs/{run}`                            | Core  |
| Runs             | `PATCH /projects/{p}/runs/{run}/entries/{tc}`               | Core  |
| Defects          | `GET /projects/{p}/defects`                                 | Core  |
| Defects          | `GET /projects/{p}/defects/{id}`                            | Core  |
| Defects          | `GET /projects/{p}/attachments/{attachmentId}`              | Core  |
| Defects          | `DELETE /projects/{p}/attachments/{attachmentId}`           | Core  |
| Defects          | `POST /projects/{p}/attachments`                            | Core  |
| Defects          | `POST /projects/{p}/defects`                                | Core  |
| Defects          | `POST /projects/{p}/defects/{id}/start-fixing`              | Core  |
| Defects          | `POST /projects/{p}/defects/{id}/mark-fixed`                | Core  |
| Defects          | `POST /projects/{p}/defects/{id}/mark-invalid`              | Core  |
| Defects          | `POST /projects/{p}/defects/{id}/start-retest`              | Core  |
| Defects          | `POST /projects/{p}/defects/{id}/retest`                    | Core  |
| Defects          | `POST /projects/{p}/defects/{id}/reopen`                    | Core  |
| Defects          | `POST /projects/{p}/defects/{id}/assign`                    | Core  |
| Defects          | `POST /projects/{p}/defects/draft`                          | Core  |
| Dashboard        | `GET /projects/{p}/dashboard`                               | Core  |
| My work          | `GET /projects/{p}/my-work`                                 | Core  |
| My work          | `POST /projects/{p}/assignments`                            | Later |
| Traceability     | `GET /projects/{p}/traceability`                            | Core  |
| Reports          | `GET /projects/{p}/reports`                                 | Core  |
| Reports          | `GET /projects/{p}/reports/export.csv`                      | Core  |
| Activity         | `GET /projects/{p}/activity`                                | Core  |
| Search           | `GET /projects/{p}/search`                                  | Later |

## Conventions

- Every path starts with `/api`, on the host in `VITE_API_BASE_URL`. Requests send the session cookie (`credentials: 'include'`).
- JSON request and response bodies with `camelCase` keys, except the SRS upload, which is `multipart/form-data`.
- Lists come wrapped as `{ "items": [...] }`, so paging can be added later without changing the shape.
- Times are ISO 8601 in UTC (`2026-11-25T10:58:00.000Z`). Days without a time are `2026-12-20`.
- Fixed sets of values are lowercase kebab-case: `pending-review`, `in-progress`, `not-run`, `wrong-input`. The frontend turns them into the labels people see.
- Item IDs are the human IDs shown in the UI and are unique per project: `REQ-014`, `SC-007`, `TC-031`, `BUG-007`, and run numbers such as `12`. Projects may add a custom project prefix; the standard `REQ`, `SC`, `TC`, and `BUG` prefixes remain available.
- `projectId` and person IDs are opaque strings. The frontend never parses them; the mock uses readable slugs such as `e-commerce-portal-v2` and `batool-hani`.
- The frontend checks every response against its schema. A response that doesn't match shows an error page naming the endpoint and the field, so contract drift is caught straight away instead of breaking a screen quietly.

### Editing approved items

The two rules differ on purpose, and the backend should apply them exactly as below:

- **Approved requirements can't be edited directly.** Someone with `approve` first returns the requirement to review, then it can be edited and approved again. Changing a requirement's wording changes what is being tested, so the change gets a fresh review.
- **Approved scenarios and test cases can be edited by someone with `approve`, and they stay approved.** These edits complete the details of something already agreed, such as adding the test data a generation asked for. A QA engineer (`edit` without `approve`) can edit drafts only.

In both cases AI output never overwrites an approved item, and editing a rejected item sends it back to Pending review.

### Errors

Every error is a non-2xx status with this body:

```json
{
  "error": {
    "code": "validation",
    "message": "Check the highlighted fields, then try again.",
    "fields": { "reason": "Write a reason before you reject it." }
  }
}
```

- `code` is a short machine-readable string, such as `validation`, `forbidden`, `not_found`, `conflict`, `invalid_credentials` or `link_expired`.
- `message` is shown to people as written. Say what happened, then what to do, in plain sentences with no exclamation marks.
- `fields` appears only for validation errors (`422`) and maps a request field to the message shown under it.
- `401` means there's no valid session. The frontend clears what it holds and goes to Sign in. Sign-in itself answers wrong details with `422 invalid_credentials`, not `401`.
- `403` means the person's role doesn't allow the action. Data a role must not see is left out of responses rather than refused.
- `404` shows the Not found page.
- `409 conflict` means the item's current state doesn't allow the action, for example closing a defect that is already Closed, or starting an analysis while one is running. The message says why.
- `410 link_expired` means a password reset link is expired, used or unknown. The frontend shows This link has expired.

## Connecting the frontend

1. `cd frontend`, then copy `.env.example` to `.env` if it isn't there yet. In `.env`, set `VITE_API_MODE=live` and `VITE_API_BASE_URL` to the backend's address, for example `http://localhost:8000`, without `/api` (the frontend adds it). Run `npm run dev`, or restart it if it was running.
2. Sign-in uses a session cookie, which must be `HttpOnly`. Every request is sent with `credentials: 'include'`, so the server must allow the frontend's origin with credentials:
   - `Access-Control-Allow-Origin` set to that exact origin (`http://localhost:5173` in development), never `*`
   - `Access-Control-Allow-Credentials: true`
   - `Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE`
   - `Access-Control-Allow-Headers: Content-Type`, since JSON requests send `Content-Type: application/json` and the browser checks that with a preflight `OPTIONS` request first
3. When a response doesn't match this contract, the frontend shows an error page that names the endpoint and the field, such as `GET /api/projects/p/requirements · items.3.status`. Send that to the frontend developer.

## Permissions

The frontend never decides permissions from a role name. It shows or hides each action from the `capabilities` array the API sends for the current project, and the backend enforces every permission on its side.

| Capability    | Lets the person                                                                                                                                |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `workspace`   | Open the dashboard, My work, requirements, test scenarios, test cases and test runs                                                            |
| `upload`      | Add requirements (upload an SRS or type them in) and start an AI analysis                                                                      |
| `approve`     | Approve, reject and edit requirements; approve or reject scenarios and test cases; set priority, and start scenario or test-case generation    |
| `edit`        | Edit scenario and test-case drafts                                                                                                             |
| `test`        | Run tests, record results and retest; add approved test cases to an active run                                                                 |
| `trace`       | Open traceability and follow trace links                                                                                                       |
| `manage`      | Open reports, members, the activity log and project settings; create test runs and assign work                                                 |
| `owner`       | Use the danger zone: change the project manager, delete the project                                                                            |
| `fix`         | Start fixing a defect assigned to them, mark it fixed or mark it invalid                                                                       |
| `report`      | Report a defect from a failed or blocked test. Leave it out for QA engineers while Project settings has "QA engineers can report defects" off  |
| `approve-all` | Use Approve all on Requirements, Test scenarios and Test cases. Leave it out for everyone while Project settings has "Allow bulk approval" off |

Everyone in a project can open Defects (developers see only the defects assigned to them), Search, Notifications and their account.

The mock assigns these per role, then takes away `report` and `approve-all` as the project's review rules say:

| Role            | Capabilities                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| Project manager | `workspace`, `upload`, `approve`, `edit`, `test`, `trace`, `manage`, `owner`, `fix`, `report`, `approve-all` |
| QA lead         | `workspace`, `upload`, `approve`, `edit`, `test`, `trace`, `manage`, `report`, `approve-all`                 |
| QA engineer     | `workspace`, `edit`, `test`, `trace`, `report`                                                               |
| Developer       | `fix`                                                                                                        |

## Endpoints

Each endpoint lists its tag, who may call it (a capability, "any member" of the project, or "signed in"), the request, the response, its errors, and the screen that uses it. `{p}` is the `projectId`. Every endpoint can also answer `401` (no session) as described under Errors; it isn't repeated below.

### Session and sign-in

#### `GET /session` · Core

Signed in. Used by every screen: it tells the frontend who the person is and what they may do in each project.

Response `200`:

```json
{
  "user": {
    "id": "batool-hani",
    "firstName": "Batool",
    "lastName": "Hani",
    "name": "Batool Hani",
    "email": "batool.hani@shop-team.com"
  },
  "memberships": [
    {
      "projectId": "e-commerce-portal-v2",
      "projectName": "E-Commerce Portal v2",
      "role": "qa-lead",
      "capabilities": ["workspace", "upload", "approve", "edit", "test", "trace", "manage"]
    }
  ]
}
```

- `role` is one of `project-manager`, `qa-lead`, `qa-engineer`, `developer`, and is shown as a label only. The frontend decides what to show from `capabilities`.
- `firstName` and `lastName` fill the Profile form in Account settings; `name` is how the person is shown everywhere else.
- The project someone last opened is kept by the frontend, not the API.

#### `POST /auth/sign-in` · Core

Anyone. Sign in screen.

Request: `{ "email": "batool.hani@shop-team.com", "password": "…" }`. Response `200`: the same body as `GET /session`, and the session cookie is set.

Errors: `422 invalid_credentials` when the email and password don't match ("That email and password don't match. Check them, or reset your password."). Never `401`, which would send the person back to Sign in. `422 validation` for an empty field.

#### `POST /auth/register` · Core

Anyone. Create your account screen. Register doesn't ask for a role: whoever creates a project later becomes its project manager.

Request: `{ "firstName": "Omar", "lastName": "Saleh", "email": "omar@uni.edu", "password": "…" }`. The password has at least 8 characters, with a number.

Response `201`: a session with no memberships, and the person is signed in.

Errors: `422 validation`, with `fields.email` when the email already has an account ("An account with this email already exists. Sign in instead.").

#### `POST /auth/forgot-password` · Core

Anyone. Reset your password screen.

Request: `{ "email": "…" }`. Response `202` with no body, whether or not the email has an account, so the answer doesn't reveal who is registered.

When the email has an account, the backend emails a link to `{frontend}/reset-password/{token}`. A token works for 1 hour and only once, and asking again replaces any earlier token for that account. The Check your email screen's "Send it again" calls this endpoint again with the same email.

#### `GET /auth/reset-password/{token}` · Core

Anyone. Choose a new password screen, as it opens, so a dead link shows This link has expired straight away instead of after the person has typed a new password.

Response `204` when the token can still be used.

Errors: `410 link_expired` when the token is expired, already used or unknown. All three answer the same, so a token never reveals which it was.

#### `POST /auth/reset-password` · Core

Anyone. Choose a new password screen.

Request: `{ "token": "…", "password": "…" }`. The password has at least 8 characters, with a number. Response `204`. The token is used up, and every session of that account ends, including one in this browser, so the person signs in again with the new password (the Password changed screen says they've been signed out on other devices).

Errors: `410 link_expired`, as for `GET /auth/reset-password/{token}`. `422 validation` with `fields.password` for a password that breaks the rules.

#### `POST /auth/sign-out` · Core

Signed in. The account menu. Response `204`, and the session cookie is cleared.

### Account

#### `PATCH /account/profile` · Core

Signed in. Account settings, Profile.

Request: `{ "firstName", "lastName", "email" }`. Response `200`: the user (`{ "id", "firstName", "lastName", "name", "email" }`), as in `GET /session`.

Errors: `422 validation` with `fields.email` when another account uses the email.

#### `POST /account/password` · Core

Signed in. Account settings, Password.

Request: `{ "current": "…", "next": "…" }`. Response `204`.

Errors: `422 validation` with `fields.current` ("That isn't your current password.") or `fields.next` (at least 8 characters, with a number).

#### `GET /account/notification-settings` and `PUT /account/notification-settings` · Core

Signed in. Account settings, Email me when.

Body (both the `PUT` request and both responses): `{ "email": { "defect-assigned": true, "run-started": false } }`. Keys are `analysis-ready`, `test-failed`, `defect-reopened`, `member-joined`, `defect-assigned`, `fix-failed-retest`, `fix-closed`, `tests-assigned`, `retest-ready`, `review-decision` and `run-started`. A key that's left out keeps the server's default. People always see notifications in the app; these switches add email.

### Projects

#### `GET /projects` · Core

Signed in. Your projects screen.

Response `200`: `{ "items": [Project] }`, only the projects the person is a member of.

```json
{
  "id": "e-commerce-portal-v2",
  "name": "E-Commerce Portal v2",
  "description": "Web shop rebuild: accounts, cart, checkout and payments",
  "role": "qa-lead",
  "stage": "reviewing-requirements",
  "solo": false
}
```

`stage` is one of `getting-started`, `reviewing-requirements`, `designing-tests`, `running-tests`, `fixing-defects`, `closing-defects`, shown as a short status on the project card.

#### `POST /projects` · Core

Signed in. Create project dialog on Your projects.

Request: `{ "name": "Thesis tools", "description": "…", "team": "solo" }`, where `team` is `solo` or `team`. Response `201`: the new `Project`. The creator becomes its project manager.

Errors: `422 validation` with `fields.name` ("Give the project a name.").

#### `GET /projects/{p}/counts` · Core

Any member. The sidebar, the phone tab bar and the More sheet.

Response `200`: `{ "myWork": 9, "pendingReview": 5, "openDefects": 7 }`.

- `myWork` counts what is waiting on this person: requirements and AI drafts assigned to them for review, their not-run tests in active runs, their blocked tests that are ready to run again, defects waiting for their retest, and (with `fix`) defects assigned to them that still need fixing.
- `pendingReview` counts requirements in Pending review, or `0` without `workspace`.
- `openDefects` counts defects that aren't Closed or Invalid. A developer counts only the defects assigned to them.

Errors: `404` when the project doesn't exist or the person isn't a member.

### Invitations

#### `GET /invitations` · Core

Signed in. Your projects, the invitation cards.

Response `200`: `{ "items": [Invitation] }`, the invitations sent to the person's email.

```json
{
  "id": "inv-mobile-banking",
  "project": {
    "id": "mobile-banking-app",
    "name": "Mobile banking app",
    "description": "…"
  },
  "role": "qa-engineer",
  "invitedBy": { "id": "lina-saeed", "name": "Lina Saeed" },
  "at": "2026-11-25T08:00:00.000Z"
}
```

#### `POST /invitations/{id}/accept` and `POST /invitations/{id}/decline` · Core

Signed in, and the invitation was sent to their email. Your projects.

Accept answers `200` with the joined `Project`, and notifies the person who invited them. Decline answers `204`.

Errors: `404` for an invitation that doesn't exist or isn't theirs.

### Project settings

#### `GET /projects/{p}/settings` · Core

`manage`. Project settings, and New test run, which offers `environments` as the run's environment.

```json
{
  "name": "E-Commerce Portal v2",
  "description": "…",
  "targetDate": "2026-12-20",
  "prefixes": {
    "requirement": "REQ",
    "scenario": "SC",
    "testCase": "TC",
    "defect": "BUG"
  },
  "environments": ["Staging, Chrome 130", "Staging, Firefox 132"],
  "rules": {
    "bulkApproval": true,
    "rejectReason": true,
    "engineersReportDefects": true
  },
  "ai": {
    "flagVague": true,
    "flagMissing": true,
    "flagContradictions": true,
    "suggestRewrites": true
  },
  "language": "en",
  "projectManager": { "id": "maria-ayman", "name": "Maria Ayman" },
  "counts": { "requirements": 26, "testCases": 41, "runs": 12, "defects": 15 }
}
```

- `prefixes` are fixed and shown read-only.
- The two rules that are always on (AI output stays a draft until approved, and a defect is retested before it closes) aren't settings, so they aren't in `rules`. `rejectReason` is always `true`: Project settings shows Ask for a reason when rejecting as locked on.
- `language` is `en` or `ar`, the language of AI suggestions and test steps.
- `counts` is what deleting the project removes: every requirement (drafts and rejected ones included), test case, run and defect in it. The Delete project dialog shows them, leaving out the zeros.

#### `PATCH /projects/{p}/settings` · Core

`manage`. Project settings: Details, Save changes, sends `{ "name": "…", "description": "…", "targetDate": "2027-02-18" }`; Target date is optional and can be cleared with `null`. Each Review rules and AI analysis switch saves as soon as it's flipped and sends only its own key, for example `{ "rules": { "bulkApproval": false } }` or `{ "ai": { "flagVague": false } }`; Language of suggestions sends `{ "language": "ar" }`. Environments, Save changes, sends the whole list in order, for example `{ "environments": ["Staging, Firefox 133", "Staging, Safari 18"] }`. On an error the switch goes back and the error's `message` shows in a toast.

Request: any of `name`, `description`, `targetDate`, `environments`, `rules`, `ai`, `language`; leave out what isn't changing. `rules` and `ai` are partial: merge the keys sent into the stored ones and keep the rest. `rules` takes `bulkApproval` and `engineersReportDefects` only; `rejectReason` is always `true` (rejecting always needs a reason) and can't be changed. `environments` replaces the whole list: trim each name; the list must have at least one, each 1–80 characters, with no two the same ignoring case. Runs and results keep the environment they recorded, even after it leaves the list. `prefixes` and `projectManager` can't be changed here. Response `200`: the full settings. The new name shows in `GET /session` and `GET /projects` straight away.

Errors: `422 validation` with the same rules as `POST /projects`: `fields.name` ("Give the project a name." or "Keep it under 80 characters.") and `fields.description` ("Keep it under 240 characters."); `fields.targetDate` for an invalid date; `fields.environments` ("Keep at least one environment."), or `fields["environments.1"]` for one entry ("Name the environment.", "Keep it under 80 characters." or "That environment is already in the list.").

#### `POST /projects/{p}/transfer` · Core

`owner`. Project settings, Danger zone, Change project manager. The picker lists the project's members (from `GET /projects/{p}/members`) other than the person themselves, leaving out pending invitations; after a confirm dialog, Change project manager sends the choice.

Request: `{ "memberId": "batool-mahmoud" }`. Response `204`. The chosen member becomes project manager, and the person who made the change stays on as a QA lead. The frontend then reloads `GET /session`, so the Danger zone disappears for them.

Errors: `422 validation` with `fields.memberId` ("Choose someone else who is already in this project.") when the member isn't in the project, is only invited, or is the person themselves. The dialog shows that message.

#### `DELETE /projects/{p}` · Core

`owner`. Project settings, Danger zone, Delete project. The dialog asks the person to type the project name, then Delete forever sends it. The frontend goes to Your projects and forgets everything it held for the project.

Request: `{ "confirmName": "E-Commerce Portal v2" }`. Response `204`. Every requirement, test, result, defect and notification in the project is removed for everyone.

Errors: `422 validation` with `fields.confirmName` ("Type the project name exactly as it’s shown.") when the name isn't typed exactly, case included. The dialog shows that message.

### Members

#### `GET /projects/{p}/members` · Core

`workspace`. Members, and every assignee picker (assign work, run assignees, the developer on a defect report).

Response `200`: `{ "items": [Member] }`. Everyone with `workspace` gets names, roles and `capabilities` (pickers use them to offer only people who can do the work); with `manage`, each member also has `email`, `status` and `workload`, and pending invitations are listed with `status: "invited"`, the invited address as both `name` and `email`, and no capabilities. Members shows them as Invited, with no workload.

```json
{
  "id": "batool-hani",
  "name": "Batool Hani",
  "role": "qa-lead",
  "capabilities": ["workspace", "upload", "approve", "edit", "test", "trace", "manage"],
  "email": "batool.hani@shop-team.com",
  "status": "active",
  "workload": { "assigned": 19, "done": 11, "unit": "items" }
}
```

`workload.unit` is `defects` for developers (defects assigned, and how many are fixed or closed) and `items` for everyone else (tests in active runs and items to review, and how many are done).

#### `POST /projects/{p}/invitations` · Core

`manage`. The Invite people dialog, on Members and after creating a team project on Your projects.

Request: `{ "emails": ["name@company.com"], "role": "qa-engineer" }`. `role` is `qa-lead`, `qa-engineer` or `developer`; nobody is invited as project manager. Response `204`.

Errors: `422 validation` with `fields.emails` when an address is invalid or already in the project.

#### `PATCH /projects/{p}/members/{memberId}` · Core

`manage`. Members, the role picker on each row. The picker opens a confirm dialog first ("Make Qays Kaled a QA engineer?") and saves only after Change role.

Request: `{ "role": "qa-engineer" }`. `role` is `qa-lead`, `qa-engineer` or `developer`; nobody becomes project manager here. Response `204`. Work already assigned to the member stays assigned to them.

Errors: `422 validation` for the project manager's row (the project manager changes only through `POST /projects/{p}/transfer`) or for the person's own role, with a `message` the dialog shows as it is; `422` with `fields.role` for any other role value; `404` for someone who isn't a member of the project. The Members table shows no picker on those rows, so these are safety nets.

### Notifications

Notifications belong to a person and are tagged with a project. The bell and the Notifications page show the current project's.

#### `GET /notifications` · Core

Signed in. The bell, the phone notifications sheet and the Notifications page.

Query: `projectId` (optional) and `unread=true` (optional). Response `200`: `{ "items": [Notification] }`, newest first.

```json
{
  "id": "note-1",
  "projectId": "e-commerce-portal-v2",
  "title": "Qays Kaled marked BUG-007 as fixed",
  "detail": "Off-by-one in the attempt counter. Waiting for Batool Mahmoud to retest.",
  "at": "2026-11-25T10:53:00.000Z",
  "unread": true,
  "actor": { "type": "person", "id": "qays-kaled", "name": "Qays Kaled" },
  "target": { "type": "defect", "id": "BUG-007" }
}
```

- `actor` is a person or `{ "type": "ai" }`.
- `target` says what the notification opens: `requirement`, `requirements`, `scenario`, `scenarios`, `test-case`, `test-cases`, `run`, `defect`, `my-work`, `members`, or a finished AI job (`analysis`, `scenario-generation` or `test-case-generation`, with the job ID), with the item's ID where there is one. The frontend turns it into a link.

Errors: `404` when `projectId` is a project the person isn't in.

#### `POST /notifications/{id}/read` · Core

Signed in. Opening a notification. Response `204`. Errors: `404` for a notification that isn't the person's.

#### `POST /notifications/read-all` · Core

Signed in. Notifications, Mark all as read. Query: `projectId` (optional) limits it to one project. Response `204`.

### Requirements

A requirement has a short `title`, used on every screen, and the `text` quoted from the SRS ("The system shall…"). Its review status is `pending-review`, `approved` or `rejected`. AI output stays a draft until someone with `approve` approves it, and approved requirements are never overwritten by AI output.

#### `GET /projects/{p}/requirements` · Core

`workspace`. Requirements (the review list) and the requirement pickers.

Query, all optional: `status` (`pending-review`, `approved` or `rejected`), `search` (matches the ID, title or text, ignoring case) and `assignee` (a person ID, or `me`).

Response `200`: `{ "items": [RequirementSummary] }`, in ID order.

```json
{
  "id": "REQ-015",
  "title": "Reset the password at any time",
  "text": "Users shall be able to reset their password at any time.",
  "section": "Authentication",
  "status": "pending-review",
  "priority": null,
  "openFindings": 3,
  "assignee": { "id": "batool-hani", "name": "Batool Hani" }
}
```

`priority` is `critical`, `high`, `medium`, `low` or `null` (not set yet).

#### `GET /projects/{p}/requirements/{id}` · Core

`workspace`. The requirement detail panel.

Response `200`: the summary fields plus:

```json
{
  "type": "functional",
  "origin": "ai",
  "confidence": 0.86,
  "source": { "file": "SRS_v2.pdf", "section": "Authentication", "page": 7 },
  "original": null,
  "addedBy": { "id": "batool-hani", "name": "Batool Hani" },
  "addedAt": "2026-11-26T09:12:00Z",
  "findings": [
    {
      "n": 3,
      "kind": "contradiction",
      "text": "REQ-014 locks the account for 15 minutes, but a reset at any time would defeat the lockout.",
      "phrase": "at any time",
      "related": "REQ-014",
      "resolved": false
    }
  ],
  "rewrite": {
    "text": "Users shall be able to reset their password through an emailed link that stays valid for 1 hour, except during an active lockout."
  },
  "rejectionReason": null,
  "decidedBy": null,
  "decidedAt": null,
  "scenarios": [
    {
      "id": "SC-007",
      "title": "Lock on the 5th failed login in a row",
      "status": "approved"
    }
  ],
  "history": [{ "at": "…", "actor": { "type": "ai" }, "action": "drafted", "note": null }]
}
```

- `type` is `functional` or `non-functional`. `origin` is `ai` (split out of an SRS by the analysis) or `person` (typed in on Write them in). Typed lines come back as `person` with `confidence: null`, even though the analysis splits and checks them, and they can still have findings. `confidence` is the AI's confidence from 0 to 1, or `null` for a person's.
- `source.file` is `null` for requirements typed in by hand.
- `original` is the text as it was first written (in the SRS, or typed in), once `text` differs from it after an accepted rewrite or an edit. It's `null` while the text is unchanged.
- `addedBy` is the person who uploaded the SRS or typed the requirement in, and `addedAt` is when the requirement was added. `addedBy` is `null` if that person's account no longer exists.
- `findings[].phrase` is the exact words in `text` the finding is about, which the panel highlights and numbers. It's `null` when the finding is about the whole requirement, or the words are no longer in the text.
- `findings[].kind` is `ambiguous`, `missing-information` or `contradiction`. `related` points at the other requirement in a contradiction.
- `history[].action` is `created`, `drafted`, `edited`, `approved`, `rejected`, `returned-to-review`, `priority-set`, `rewrite-accepted` or `finding-resolved`.

Errors: `404` for an ID that doesn't exist in the project.

#### `POST /projects/{p}/srs` · Core

`upload`. Add requirements, Upload SRS.

Request: `multipart/form-data` with one or more `files` fields. Each file is PDF, DOCX or TXT, up to 10 MB; the files are analyzed together. Response `202`: `{ "jobId": "…" }` for an [analysis job](#jobs).

Errors:

- `422 validation` with `fields.files` for a missing file, a wrong type ("SRS.png: Use a PDF, DOCX or TXT file.") or a file over 10 MB.
- `409 conflict` while another analysis is running in the project.

#### `POST /projects/{p}/requirements/typed` · Core

`upload`. Add requirements, Write them in.

Request: `{ "text": "…" }`, one requirement per line. Numbering and bullets are ignored. Response `202`: `{ "jobId": "…" }` for an analysis job, which splits and checks the lines like an uploaded SRS. The requirements it adds have `origin: "person"` and `confidence: null`, and may have findings.

Errors: `422 validation` with `fields.text` when it's empty, and `409 conflict` as above.

#### Reviewing: approve, reject and return to review

All need `approve` and answer `200` with the full requirement. Requirements, the detail panel.

- `POST /projects/{p}/requirements/{id}/approve` · Core. `409` if it's already approved.
- `POST /projects/{p}/requirements/{id}/reject` · Core. Request: `{ "reason": "Duplicate of REQ-017." }`; the reason is required and kept with the requirement. `409` if it's already rejected, or if approved scenarios are built on it.
- `POST /projects/{p}/requirements/{id}/return-to-review` · Core. Used by Undo after an approve or reject, and by Return to review on a decided requirement. `409` if it's already pending review, or if approved scenarios are built on it.
- `POST /projects/{p}/requirements/approve-all` · Core. Requirements, Approve all without findings. `approve-all`. Approves every requirement in Pending review that has no open findings; Undo returns each one to review. Response `200`: `{ "approved": ["REQ-012", "REQ-020"] }`. `403` while Project settings has "Allow bulk approval" off, with the message "Bulk approval is turned off in Project settings. Approve each item on its own."

#### `PATCH /projects/{p}/requirements/{id}` · Core

`approve`. The detail panel, Edit. Requirements are edited only by the people who decide on them; a QA engineer reads them.

Request: `{ "title", "text", "section", "type" }`. Response `200`: the full requirement. Editing a rejected requirement sends it back to Pending review.

Errors: `409` for an approved requirement ("Return it to review before you edit it.").

#### `PATCH /projects/{p}/requirements/{id}/priority` · Core

`approve`. Request: `{ "priority": "high" }`. Response `200`: the full requirement.

#### `POST /projects/{p}/requirements/{id}/accept-rewrite` · Core

`approve`. The detail panel, Accept rewrite and Edit text. Replaces the text with the suggested rewrite and resolves the findings. Response `200`: the full requirement.

Request, optional: `{ "text": "…" }`, the rewrite as edited before accepting it. Without a body, the suggestion is used as it is.

Errors: `422 validation` with `fields.text` when `text` is sent empty, and `409` when there's no suggestion, or the requirement is approved.

#### `POST /projects/{p}/requirements/{id}/findings/{n}/resolve` · Core

`approve`. The detail panel, Resolve. Marks one finding as resolved without changing the text. Response `200`: the full requirement. Errors: `404` for a finding that doesn't exist.

#### `POST /projects/{p}/requirements/{id}/reanalyze` · Core

`approve`. The detail panel, Re-analyze. Starts an `analysis` [job](#jobs) for this one requirement and dispatches it to WF-02; `files` and the job's items hold its ID. WF-02 uses the project's saved `language` and AI checks. When the authenticated callback completes, the requirement's findings and suggested rewrite are replaced with the new ones; its text, status and history don't change. Results are discarded if the requirement was approved while the job was running. Response `202`: `{ "jobId": "…" }`.

Errors: `409` when the requirement is approved ("Return it to review first."), or while another analysis is running in the project.

### Test scenarios

A scenario belongs to one approved requirement. Like requirements, it has a review status (`pending-review`, `approved`, `rejected`), and AI drafts stay drafts until someone with `approve` approves them. Only approved scenarios move on to test cases.

#### `GET /projects/{p}/scenarios` · Core

`workspace`. Test scenarios (grouped by requirement in the UI), and Requirements, which counts the approved requirements that have no scenarios yet for "Generate scenarios from 19 approved" and hides the button when there are none.

Query, all optional: `status`, `requirement` (a requirement ID) and `search` (ID or title). Response `200`: `{ "items": [ScenarioSummary] }`.

```json
{
  "id": "SC-007",
  "title": "Lock on the 5th failed login in a row",
  "type": "negative",
  "priority": "high",
  "status": "approved",
  "origin": "ai",
  "requirement": {
    "id": "REQ-014",
    "title": "Lock the account for 15 minutes after 5 failed logins"
  },
  "testCases": [
    {
      "id": "TC-031",
      "title": "Lock the account after 5 consecutive failed logins",
      "status": "approved",
      "lastResult": "failed"
    }
  ]
}
```

`type` is `positive` or `negative`. `lastResult` is the most recently recorded result in any run (`not-run`, `passed`, `failed` or `blocked`), separate from the review status. `origin` is always `ai`: scenarios only come from scenario generation, and nobody creates one by hand. Any other value is refused as a contract error.

#### `GET /projects/{p}/scenarios/{id}` · Core

`workspace`. Scenario detail. Response `200`: the summary fields plus `description`, `precondition` (or `null`), `testData` (`[{ "label": "Email", "value": "test.user@shop.com" }]`), `rejectionReason` and `history` (as for requirements). Errors: `404`.

Each of its `testCases` also carries where it last ran and the defects raised from it, for the Test cases panel and Along the line ("Failed at step 3 in Run 12", then `BUG-007`):

```json
{
  "id": "TC-031",
  "title": "Lock the account after 5 consecutive failed logins",
  "status": "approved",
  "lastResult": "failed",
  "lastRun": { "number": 12, "step": 3 },
  "defects": [
    {
      "id": "BUG-007",
      "title": "Account locks after 6 failed attempts instead of 5",
      "status": "open"
    }
  ]
}
```

`lastRun` is the run of the last recorded result, or `null` if it has never run. `step` is the step that failed or was blocked, and `null` when it passed.

#### `PATCH /projects/{p}/scenarios/{id}` · Core

`edit`. Scenario detail, Edit.

Request: `{ "title", "description", "precondition", "type", "testData" }`. Response `200`: the full scenario.

- A QA engineer can edit drafts. An approved scenario can be edited only with `approve` (for example to add the test data generation asked for), and it stays approved.
- Editing a rejected scenario sends it back to Pending review.

Errors: `409` when someone without `approve` edits an approved scenario.

#### `POST /projects/{p}/scenarios/{id}/approve` and `…/reject` · Core

`approve`. Test scenarios and scenario detail. Reject takes `{ "reason": "…" }` (required). Both answer `200` with the full scenario.

Errors: `409` when it's already in that state, or (for reject) when approved test cases are built on it.

#### `POST /projects/{p}/scenarios/{id}/return-to-review` · Core

`approve`. Test scenarios, Undo after an approve or reject. Response `200`: the full scenario, back in `pending-review` with no rejection reason.

Errors: `409` when it's already pending review, or when approved test cases are built on it.

#### `PATCH /projects/{p}/scenarios/{id}/priority` · Core

`approve`. Scenario detail, the Priority field in Edit, sent after the `PATCH` when the priority changed. Request: `{ "priority": "high" }`. Response `200`: the full scenario.

#### `POST /projects/{p}/scenarios/approve-all` · Core

`approve-all`. Test scenarios, Approve all pending, which shows only while something is pending. Approves every scenario in Pending review. Response `200`: `{ "approved": ["SC-004", "SC-009"] }`. Undo on its toast sends `return-to-review` for each ID. Errors: `403` while Project settings has "Allow bulk approval" off, with the message "Bulk approval is turned off in Project settings. Approve each item on its own."

#### `POST /projects/{p}/scenarios/generate` · Core

`approve`. Requirements, "Generate scenarios from 21 approved", and Try again on the generation page when a run stopped. Starts a `scenario-generation` [job](#jobs) for the approved requirements that have no scenarios yet. Response `202`: `{ "jobId": "…" }`. The frontend then opens the progress page at `/projects/{p}/scenarios/generate?job={jobId}`.

While it runs, the job also has `items`, one per requirement it reads, for the progress page ("9 of 21 requirements read"):

```json
{
  "id": "REQ-014",
  "title": "Lock the account for 15 minutes after 5 failed logins",
  "progress": "running",
  "drafted": 0
}
```

`progress` is `waiting`, `running` or `done`, and `drafted` counts the scenarios drafted for it so far. When the job is done, `result` is:

```json
{
  "drafted": 9,
  "read": 21,
  "covered": 19,
  "duplicates": 0,
  "tooVague": [
    {
      "requirement": { "id": "REQ-021", "title": "Be easy to use" },
      "reason": "Too vague to test. Say what “easy” means in a way someone can check."
    }
  ],
  "groups": [
    {
      "requirement": {
        "id": "REQ-014",
        "title": "Lock the account for 15 minutes after 5 failed logins"
      },
      "scenarios": [
        {
          "id": "SC-007",
          "title": "Lock on the 5th failed login in a row",
          "type": "negative"
        }
      ]
    }
  ]
}
```

The drafts are saved as AI drafts in Pending review, and the person who started the job is notified ("9 scenario drafts are ready for review"). `duplicates` reports approved requirements skipped because an earlier approved requirement in the project has identical normalized text; only the first copy is used for scenario generation. The frontend treats an omitted `duplicates` value as zero for compatibility with existing backend responses.

Errors: `409` when every approved requirement already has scenarios, or while another scenario generation is running in the project. The `message` is shown as it is, in a toast.

### Test cases

A test case belongs to one approved scenario. It carries a review status and, separately, its last result. Only approved test cases can be added to a run.

#### `GET /projects/{p}/test-cases` · Core

`workspace`. Test cases (grouped by scenario in the UI).

Query, all optional: `status`, `result` (the last result), `scenario` (a scenario ID) and `search` (ID or title). Response `200`: `{ "items": [TestCaseSummary] }`.

```json
{
  "id": "TC-031",
  "title": "Lock the account after 5 consecutive failed logins",
  "type": "limit",
  "priority": "high",
  "status": "approved",
  "origin": "ai",
  "lastResult": "failed",
  "scenario": {
    "id": "SC-007",
    "title": "Lock on the 5th failed login in a row"
  },
  "assignee": { "id": "batool-mahmoud", "name": "Batool Mahmoud" }
}
```

`type` is `normal`, `wrong-input` or `limit`. `assignee` is who runs it in the current active run, if anyone. `origin` is always `ai`, as for scenarios: test cases only come from test-case generation.

#### `GET /projects/{p}/test-cases/{id}` · Core

`workspace`. Test case detail, along the line back to its requirement.

Response `200`: the summary fields plus:

```json
{
  "requirement": {
    "id": "REQ-014",
    "title": "Lock the account for 15 minutes after 5 failed logins"
  },
  "precondition": "An active account exists.",
  "testData": [{ "label": "Email", "value": "test.user@shop.com" }],
  "steps": [
    {
      "n": 3,
      "action": "Sign in with the wrong password a 5th time.",
      "expected": "the account locks for 15 minutes."
    }
  ],
  "runs": [
    {
      "number": 12,
      "name": "Sprint 4 regression",
      "result": "failed",
      "failedStep": 3,
      "at": "…",
      "ranBy": { "id": "batool-mahmoud", "name": "Batool Mahmoud" }
    }
  ],
  "defects": [
    {
      "id": "BUG-007",
      "title": "Account locks after 6 failed attempts instead of 5",
      "status": "fixed"
    }
  ],
  "rejectionReason": null,
  "history": []
}
```

`runs` lists every run the test case is in, newest first; `failedStep` is the step that failed or was blocked; `ranBy` is who recorded the result, or `null` while it isn't run yet. Errors: `404`.

#### `PATCH /projects/{p}/test-cases/{id}` · Core

`edit`. Test cases, Edit on the test case panel.

Request: `{ "title", "type", "precondition", "testData", "steps": [{ "action", "expected" }] }`, with at least one step. The steps are numbered in order. Response `200`: the full test case.

The same editing rules as scenarios apply. Errors: `409` when someone without `approve` edits an approved test case, and `422` with `fields.steps` when there are no steps.

#### `POST /projects/{p}/test-cases/{id}/approve` and `…/reject` · Core

`approve`. Reject takes `{ "reason": "…" }`. Both answer `200` with the full test case.

Errors: `409` when it's already in that state, or (for reject) when it already has results in a run.

#### `POST /projects/{p}/test-cases/{id}/return-to-review` · Core

`approve`. Test cases, Undo after an approve or reject, and Return to review on a decided test case. Response `200`: the full test case, back in `pending-review` with no rejection reason.

Errors: `409` when it's already pending review, or when it's in a run.

#### `PATCH /projects/{p}/test-cases/{id}/priority` · Core

`approve`. Test cases, the Priority field in Edit, sent after the `PATCH` when the priority changed. Request: `{ "priority": "high" }`. Response `200`: the full test case.

#### `POST /projects/{p}/test-cases/approve-all` · Core

`approve-all`. Test cases, Approve all pending, which shows only while something is pending. Approves every test case in Pending review. Response `200`: `{ "approved": ["TC-045"] }`. Undo on its toast sends `return-to-review` for each ID. Errors: `403` while Project settings has "Allow bulk approval" off, with the message "Bulk approval is turned off in Project settings. Approve each item on its own."

#### `POST /projects/{p}/test-cases/generate` · Core

`approve`. Test scenarios, "Generate test cases from 7 approved". Starts a `test-case-generation` [job](#jobs) for the approved scenarios that have no test cases yet. Response `202`: `{ "jobId": "…" }`.

Its `items` are the scenarios it reads, with the same `progress` and `drafted` fields. When done, `result` is:

```json
{
  "drafted": 35,
  "read": 7,
  "covered": 6,
  "needsTestData": [
    {
      "scenario": {
        "id": "SC-002",
        "title": "Refuse an email that is already registered"
      },
      "reason": "The AI needs an account that's already registered to test against. Add it as test data, then generate again."
    }
  ],
  "groups": [
    {
      "scenario": {
        "id": "SC-007",
        "title": "Lock on the 5th failed login in a row"
      },
      "testCases": [
        {
          "id": "TC-031",
          "title": "Lock the account after 5 consecutive failed logins",
          "type": "limit"
        }
      ]
    }
  ]
}
```

Each drafted test case has numbered steps, an expected result for each step, and the scenario's test data. Errors: `409` when every approved scenario already has test cases, or while another test-case generation is running.

### Test runs

A run is a set of approved test cases run by hand in one environment, named like "Run 12 · Sprint 4 regression". Each test case in a run is an entry with its own assignee and result.

#### `GET /projects/{p}/runs` · Core

`workspace`. Test runs. Response `200`: `{ "items": [RunSummary] }`, newest first. Test runs opens the current run, the same one the dashboard shows: the active run with the most tests (the newest one on a tie). With no active run, it opens the newest run.

```json
{
  "number": 12,
  "name": "Sprint 4 regression",
  "environment": "Staging, Chrome 130",
  "status": "active",
  "startedAt": "…",
  "closedAt": null,
  "counts": { "passed": 18, "failed": 3, "blocked": 1, "notRun": 12 }
}
```

#### `POST /projects/{p}/runs` · Core

`manage`. New test run.

Request:

```json
{
  "name": "Sprint 5 regression",
  "environment": "Staging, Chrome 130",
  "entries": [{ "testCaseId": "TC-031", "assigneeId": "batool-mahmoud" }]
}
```

`assigneeId` may be `null`. Response `201`: the full run. The run gets the next number in the project, and each assignee is notified of their test cases.

Errors: `422 validation` with `fields["entries.0.testCaseId"]` for a test case that isn't approved, or `fields["entries.0.assigneeId"]` for someone who can't run tests.

#### `GET /projects/{p}/runs/{run}` · Core

`workspace`. Run detail. Response `200`: the summary plus `entries`:

```json
{
  "testCase": { "id": "TC-040", "title": "Pay with a valid Visa card" },
  "scenario": { "id": "SC-010", "title": "Pay for an order by credit card" },
  "assignee": { "id": "batool-hani", "name": "Batool Hani" },
  "result": "blocked",
  "blocked": {
    "step": 2,
    "reason": "blocked-by-defect",
    "details": "Card payment fails for Visa numbers with spaces.",
    "defect": {
      "id": "BUG-003",
      "title": "Card payment fails for Visa numbers with spaces",
      "status": "reopened"
    }
  },
  "readyToRunAgain": false
}
```

`readyToRunAgain` turns `true` when the defect that blocked the test is closed. The test then shows under "Ready to run again" in My work, until it's run again.

Errors: `404` for a run that doesn't exist; the page shows Not found.

#### `POST /projects/{p}/runs/{run}/entries` · Core

`test`. Test cases, Add to test run, and "Add N to a run" once every test case is decided. Request: `{ "testCaseIds": ["TC-031"], "assigneeId": null }`; `assigneeId` is optional. The test cases join the run as not run. Response `200`: the full run.

Errors: `409` for a closed run, and `422 validation` with `fields["testCaseIds.0"]` for a test case that isn't approved or is already in the run, or `fields.assigneeId` for someone who can't run tests.

#### `PATCH /projects/{p}/runs/{run}` · Core

`manage`. Test runs, Close run. Close a run: request `{ "status": "closed" }`. Response `200`: the run. Errors: `409` when it's already closed.

#### `PATCH /projects/{p}/runs/{run}/entries/{tc}` · Core

`manage`. Test runs, the Assigned to select on each test of an active run. Reassign one test: request `{ "assigneeId": "batool-hani" }` (or `null`). Response `200`: the run. Errors: `409` for a closed run, `422` for someone who can't run tests.

#### `GET /projects/{p}/runs/{run}/tests/{tc}` · Core

`test`. Run a test.

```json
{
  "run": {
    "number": 12,
    "name": "Sprint 4 regression",
    "environment": "Staging, Chrome 130"
  },
  "testCase": {
    "id": "TC-031",
    "title": "…",
    "precondition": "…",
    "testData": [],
    "steps": []
  },
  "scenario": { "id": "SC-007", "title": "…" },
  "requirement": { "id": "REQ-014", "title": "…" },
  "assignee": { "id": "batool-mahmoud", "name": "Batool Mahmoud" },
  "result": "failed",
  "environment": "Staging, Chrome 130",
  "steps": [
    {
      "n": 3,
      "result": "failed",
      "actual": "The account stayed active after the 5th attempt."
    }
  ],
  "blocked": null,
  "defect": { "id": "BUG-007", "title": "…", "status": "fixed" },
  "environments": ["Staging, Chrome 130", "Staging, Firefox 132"],
  "recordedBy": { "id": "batool-mahmoud", "name": "Batool Mahmoud" },
  "recordedAt": "…"
}
```

`steps` holds the recorded result of each step (empty until the test is run). `defect` is the defect reported from this test in this run, if any. `environments` lists the project's environments to choose from.

Errors: `404` for a run that doesn't exist, or a test case that isn't in the run; the page shows Not found.

#### `PUT /projects/{p}/runs/{run}/tests/{tc}/result` · Core

`test`. Run a test, Save result and Run again later.

Step results that haven't been saved yet stay in this browser only, so they survive a reload but aren't on the server, and another device doesn't see them. They're cleared when the result is saved or the person signs out.

```json
{
  "environment": "Staging, Chrome 130",
  "steps": [
    { "n": 1, "result": "passed", "actual": null },
    { "n": 2, "result": "blocked", "actual": null },
    { "n": 3, "result": "not-run", "actual": null }
  ],
  "blocked": {
    "reason": "blocked-by-defect",
    "details": "…",
    "defectId": "BUG-003"
  }
}
```

- There's a result for every step. A failed step needs `actual` (what happened instead).
- **Steps run in order.** A step can have a result only when every step before it `passed`. A `failed` or `blocked` step ends the test, so every step after it is `not-run`. Run a test only offers the next step, and changing an earlier step clears the steps after it.
- **Blocked means the test couldn't be run, not that it failed.** A blocked step needs `blocked` with a `reason`: `environment-down`, `test-data-missing`, `blocked-by-defect`, `depends-on-test` or `other`. `blocked-by-defect` also needs `defectId` (report a new defect first if there isn't one), and `other` needs `details`. The steps after a blocked step are `not-run`, as after a failed one.
- The test's result is `failed` if any step failed, `blocked` if one is blocked, and `passed` only if every step passed. Any other mix (some steps still `not-run` and none failed or blocked) isn't finished and is refused.

Response `200`: the Run a test view.

Errors:

- `422 validation`, with `fields.steps` when a step is missing or the test isn't finished, `fields.blocked` when the reason is missing, `fields["blocked.details"]` when the reason is `other` without details, and `fields["blocked.defectId"]` for a defect that doesn't exist or is already closed.
- `422 validation` with `fields["steps.N.result"]` (`N` counts from 0) for a step out of order: "Mark step 2 before step 3." when an earlier step is `not-run`, or "Step 3 stays not run after step 2 failed." after a failed or blocked step.
- `409` for a closed run.

### Defects

A defect follows a fixed lifecycle:

| From              | Action                        | Who                            | To          |
| ----------------- | ----------------------------- | ------------------------------ | ----------- |
| Open, Reopened    | `start-fixing`                | the assigned developer (`fix`) | In progress |
| In progress       | `mark-fixed`, with a fix note | the assigned developer         | Fixed       |
| Open, In progress | `mark-invalid`, with a reason | the assigned developer         | Invalid     |
| Fixed             | `start-retest`                | `test`                         | Retest      |
| Retest            | `retest` passed               | `test`                         | Closed      |
| Retest            | `retest` failed, with a note  | `test`                         | Reopened    |
| Closed, Invalid   | `reopen`, with a note         | `test`                         | Reopened    |

`fix` actions are only for the defect's assignee, even for a project manager, who also holds `fix`. Every role sees the full report; fix notes and invalid reasons appear in Developer notes, and every retest is kept.

#### `GET /projects/{p}/defects` · Core

Any member. Defects (the board), Your defects, and Blocked by on Run a test (the defects that aren't closed or invalid). Developers (`fix` without `workspace`) only get the defects assigned to them.

Query, all optional: `status`, `severity`, `assignee` (a person ID or `me`) and `search` (ID or title). Response `200`: `{ "items": [DefectSummary] }`.

```json
{
  "id": "BUG-007",
  "title": "Account locks after 6 failed attempts instead of 5",
  "severity": "high",
  "status": "fixed",
  "assignee": { "id": "qays-kaled", "name": "Qays Kaled" },
  "reporter": { "id": "batool-mahmoud", "name": "Batool Mahmoud" },
  "testCase": {
    "id": "TC-031",
    "title": "Lock the account after 5 consecutive failed logins"
  },
  "reportedAt": "…",
  "updatedAt": "…"
}
```

`status` is `open`, `in-progress`, `fixed`, `retest`, `closed`, `reopened` or `invalid`.

#### `GET /projects/{p}/defects/{id}` · Core

Any member who can see the defect. Defect detail.

Response `200`: the summary plus:

```json
{
  "steps": ["Open the sign-in page.", "Sign in with the wrong password 4 times."],
  "expected": "The account locks for 15 minutes.",
  "actual": "The account stays active. It locks only after the 6th attempt.",
  "environment": "Staging, Chrome 130",
  "testData": [
    { "label": "Email", "value": "test.user@shop.com" },
    { "label": "Wrong password", "value": "Wrong#123" }
  ],
  "evidence": [
    {
      "id": "…",
      "name": "TC-031-step-3.png",
      "size": 253952,
      "type": "image/png",
      "url": "…"
    }
  ],
  "source": {
    "run": { "number": 12, "name": "Sprint 4 regression" },
    "testCase": { "id": "TC-031", "title": "…" },
    "step": 3
  },
  "trace": {
    "scenario": { "id": "SC-007", "title": "…" },
    "requirement": { "id": "REQ-014", "title": "…" }
  },
  "notes": [
    {
      "kind": "fix",
      "author": { "id": "qays-kaled", "name": "Qays Kaled" },
      "text": "Off-by-one in the attempt counter.",
      "at": "…"
    }
  ],
  "retests": [
    {
      "n": 1,
      "outcome": "failed",
      "by": { "id": "…", "name": "…" },
      "note": "…",
      "at": "…"
    }
  ],
  "history": [
    {
      "at": "…",
      "actor": { "id": "…", "name": "…" },
      "action": "marked-fixed",
      "status": "fixed",
      "note": "…"
    }
  ],
  "waitingOn": { "id": "batool-mahmoud", "name": "Batool Mahmoud" }
}
```

- `testData` is the test data of the test it was reported from, as it was then (empty when there was none). Developers see it too, to reproduce the defect.
- `evidence` holds the images and videos attached to the defect. Each `url` is a same-origin, session-protected URL; it is not a public storage URL. Developers can load it only when the defect is assigned to them.
- `source` is where the defect was found (`null` if it was reported outside a run). Developers see it too.
- `trace` is the chain back to the requirement. It's `null` without the `trace` capability, so developers never get it.
- `waitingOn` names who the next step waits on: the assignee while it's Open, In progress or Reopened; the reporter while it's Fixed or Invalid; whoever started the retest while it's in Retest; nobody once it's Closed.
- `history[].action` is `reported`, `assigned`, `started-fixing`, `marked-fixed`, `marked-invalid`, `started-retest`, `retest-passed`, `retest-failed` or `reopened`.

Errors: `404` for a defect that doesn't exist, or that a developer isn't assigned to.

#### `POST /projects/{p}/attachments` · Core

`test`. Report defect, Attach evidence. Each file is uploaded as soon as it's attached, before the report is sent. Request: `multipart/form-data` with one `file`: PNG or JPG up to 10 MB, or MP4/WebM up to 50 MB. Response `201`: the attachment, `{ "id", "name", "size", "type", "url" }`, where `url` is `null` until the upload is linked to a defect.

To add evidence to an existing defect, include `?defectId={id}` (for example, `?defectId=BUG-001`). The file is linked to that defect as part of the upload. A project member with `test` can add it; a developer with `fix` can add it only when the defect is assigned to them. The response includes its session-protected `url`.

Removing a screenshot in the dialog only leaves its id out of the report; nothing is sent. An upload not yet linked to a defect has no downloadable URL.

Errors: `422 validation` with `fields.file`; `404` when the defect is not in the project or the member cannot access it.

#### `GET /projects/{p}/attachments/{attachmentId}` · Core

Streams an image or video attachment inline for Evidence thumbnails and the in-app preview. Requires a signed-in project member; developers can access only files attached to defects assigned to them. The attachment must already belong to a defect in the requested project. The server checks the stored file remains inside that project's private attachment directory and serves only PNG, JPEG, MP4, or WebM bytes; it does not expose the filesystem path. It supports byte-range requests so browser video controls can seek and resume playback.

Errors: `404` if the attachment is not linked to a defect in that project, the member cannot view its defect, or the stored file is unavailable; `416` for an unsatisfiable byte range.

#### `DELETE /projects/{p}/attachments/{attachmentId}` · Core

`test` or an assigned `fix` developer. The UI must show an explicit confirmation before sending this request. Request has no body; response `204` means the attachment record and its private stored file were removed. Project members without permission receive `404` so attachment existence is not disclosed.

#### `POST /projects/{p}/defects` · Core

`report`. Run a test, Report defect: from a failed step, or "Or report a new defect" under a blocked step. Run a test sends `steps` as the actions up to the step it was reported from, and `source.step` as that step.

```json
{
  "title": "Account locks after 6 failed attempts instead of 5",
  "description": "The account locks after the sixth failed sign-in attempt.",
  "severity": "high",
  "priority": "high",
  "assigneeId": "qays-kaled",
  "steps": ["Open the sign-in page.", "…"],
  "expected": "…",
  "actual": "…",
  "environment": "Staging, Chrome 130",
  "testData": [{ "label": "Email", "value": "test.user@shop.com" }],
  "attachmentIds": ["…"],
  "source": { "run": 12, "testCaseId": "TC-031", "step": 3 }
}
```

- `environment` is the one chosen on Run a test, and `testData` is a copy of the test's test data. The dialog shows both read-only. The defect keeps them as sent, so a later edit to the test case doesn't change them.
- `description` explains the issue and its context. `priority` records how urgently it should be fixed; both are reviewed and editable before submission.
- `attachmentIds` are evidence files uploaded from this dialog with `POST /projects/{p}/attachments`, by the same person. It may be empty.
- `source` may be `null`.

Response `201`: the full defect, Open, with the next `BUG-` number and the uploaded files as its `evidence`. The developer is notified.

Errors: `422 validation` with `fields.assigneeId` for someone who can't fix defects, `fields.source` for a test that isn't in that run, or `fields.attachmentIds` for an id that isn't an upload of this person's in this project, or is already on a defect. `403` without `report`, that is for a QA engineer while Project settings has "QA engineers can report defects" off; the frontend hides Report defect then.

#### `POST /projects/{p}/defects/draft` · Core

`report`. Generates an AI-assisted defect draft from a failed or blocked test step. A blocked step must include a valid reason. The tester reviews and completes the draft before submitting it through `POST /projects/{p}/defects`.

Request:

```json
{
  "source": {
    "run": 1,
    "testCaseId": "TC-001",
    "step": 2,
    "result": "failed"
  },
  "actualNote": "Valid credentials are rejected."
}
```

Response `200`:

```json
{
  "draft": {
    "title": "Valid credentials are rejected during login",
    "description": "The test did not meet the expected result at step 2. Expected: The credentials are accepted. Tester observation: Valid credentials are rejected.",
    "severity": "medium",
    "expected": "The credentials are accepted.",
    "actual": "Valid credentials are rejected."
  }
}
```

- `source` is required. `run` and `step` must be positive integers, and `testCaseId` is the public test case ID.
- `source.result` must be `failed` or `blocked`. When it is `blocked`, `source.reason` is required and must be one of `environment-down`, `test-data-missing`, `blocked-by-defect`, `depends-on-test` or `other`.
- `actualNote` is optional text, limited to 2,000 characters.
- The test case must belong to the specified run and project.
- The selected step must exist.
- The execution result does not need to have been saved before requesting a draft.
- The draft is generated through the n8n defect draft workflow using the requirement, scenario, test case, selected step, environment and existing defects.
- Severity is one of `critical`, `high`, `medium` or `low`.
- `actual` may be null.
- Generating a draft does not persist a defect.
- The frontend submits the completed report through the existing defect creation endpoint.

Errors:

- `401` without an authenticated session.
- `403` without the required capability or when project rules prohibit QA engineers from reporting defects.
- `404` if the project, run or test case cannot be found.
- `405` for unsupported HTTP methods.
- `422` for invalid request data or an invalid step.
- `500` for an internal server error.
- `502` when the AI workflow is unavailable or returns an invalid response.

#### Lifecycle actions · Core

`POST /projects/{p}/defects/{id}/{action}`, where the action is one of the following:

- `start-fixing`: no body.
- `mark-fixed`: `{ "note": "…" }`.
- `mark-invalid`: `{ "reason": "…" }`.
- `start-retest`: no body.
- `retest`: `{ "outcome": "passed" }` or `{ "outcome": "failed", "note": "…" }`.
- `reopen`: `{ "note": "…" }`.

Each answers `200` with the full defect and notifies the person the defect now waits on. When a retest passes, every test the defect blocked becomes ready to run again, and its tester is notified ("BUG-003 is closed. TC-040 can be run again.").

Used by the Defects board (drag and Move to…) and by What happens next on the defect's page. The app shows the new status at once and sends the action once its toast closes without Undo (about 6 seconds), or at once when the tab is hidden or closed, with `keepalive`. Actions on one defect are sent in the order they were made, so the server never needs to undo anything.

Errors:

- `403` when the role lacks the capability, or for a `fix` action by someone who isn't the assignee ("BUG-012 is assigned to Lina Saeed, so only Lina Saeed can do that.").
- `409` when the defect's status doesn't allow the action ("BUG-007 is Fixed, so it can't be marked as invalid now.").
- `422 validation` for a missing note or reason.

#### `POST /projects/{p}/defects/{id}/assign` · Core

`manage`. Defect detail, Change next to Assigned developer, offered only while the defect is Open, In progress or Reopened. Like the lifecycle actions, it's sent once its toast closes without Undo. Request: `{ "assigneeId": "qays-kaled" }`. Response `200`: the full defect; the new developer is notified.

Errors: `403` without `manage`, `422 validation` with `fields.assigneeId` when the new assignee can't fix defects, and `409` for a defect that's Fixed, in Retest, Closed or Invalid.

### Dashboard

#### `GET /projects/{p}/dashboard` · Core

`workspace`. Dashboard.

```json
{
  "targetDate": "2026-12-20",
  "stages": {
    "srs": { "files": 2 },
    "requirements": { "total": 26, "approved": 21, "pending": 5 },
    "scenarios": { "total": 13, "approved": 11, "pending": 2 },
    "testCases": { "total": 35, "approved": 34, "pending": 1 },
    "run": {
      "number": 12,
      "name": "Sprint 4 regression",
      "total": 34,
      "ran": 22
    },
    "defects": { "open": 7, "critical": 1 }
  },
  "attention": [
    {
      "kind": "review-requirements",
      "count": 5,
      "item": null,
      "run": null,
      "defect": null
    },
    {
      "kind": "blocked-test",
      "count": null,
      "item": {
        "type": "test-case",
        "id": "TC-040",
        "title": "Pay with a valid Visa card"
      },
      "run": { "number": 12, "name": "Sprint 4 regression" },
      "defect": { "id": "BUG-003", "title": "…", "status": "reopened" }
    }
  ],
  "run": {
    "number": 12,
    "name": "Sprint 4 regression",
    "counts": { "passed": 18, "failed": 3, "blocked": 1, "notRun": 12 }
  },
  "defects": { "critical": 1, "high": 3, "medium": 2, "low": 1 },
  "activity": []
}
```

- **The current run** (`stages.run` and `run`) is the active run with the most tests.
- **`attention`** lists what needs someone, in this order:
  - with `approve`: counts of requirements, scenarios and test cases in Pending review (`review-requirements`, `approve-scenarios`, `approve-test-cases`)
  - `run-tests`: the person's own tests not yet run
  - `failed-test` and `blocked-test`: each failed or blocked test in the current run, with the defect reported from it or blocking it
  - `retest`: each Fixed defect waiting for a retest, with its test case

  Each entry has `count`, `item`, `run` and `defect`. Which ones are set depends on `kind`; the rest are `null`:

  | `kind`                                                           | `count`                        | `item`                                                                         | `run`           | `defect`                                                                                               |
  | ---------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------ | --------------- | ------------------------------------------------------------------------------------------------------ |
  | `review-requirements`, `approve-scenarios`, `approve-test-cases` | how many are in Pending review | `null`                                                                         | `null`          | `null`                                                                                                 |
  | `run-tests`                                                      | the person's tests not yet run | `null`                                                                         | `null`          | `null`                                                                                                 |
  | `failed-test`                                                    | `null`                         | the test case                                                                  | the current run | the defect reported from it, or `null` if none was reported yet                                        |
  | `blocked-test`                                                   | `null`                         | the test case                                                                  | the current run | the defect blocking it, or `null` when something else blocks it (environment down, missing test data…) |
  | `retest`                                                         | `null`                         | the test case to run again, or `null` if the defect was reported outside a run | `null`          | the Fixed defect                                                                                       |

- **The counts:** `defects` counts open defects by severity. `activity` has the four latest [activity entries](#activity-log).

### My work

#### `GET /projects/{p}/my-work` · Core

`workspace`. My work. Response `200`: `{ "groups": [WorkGroup] }`. Empty groups are left out, and the total number of items equals `myWork` in `GET /projects/{p}/counts`.

```json
{
  "kind": "tests-to-run",
  "items": [
    {
      "item": {
        "type": "test-case",
        "id": "TC-032",
        "title": "Reset the failed-attempt count after a successful sign-in"
      },
      "due": "2026-11-26",
      "run": { "number": 12, "name": "Sprint 4 regression" },
      "assignedBy": null,
      "openFindings": null,
      "draftedFor": null,
      "blockedBy": null,
      "blockedStep": null,
      "fixedBy": null,
      "retest": null
    }
  ]
}
```

| `kind`                   | Items                                                                             | Extra fields                                      |
| ------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------- |
| `requirements-to-review` | Requirements in Pending review assigned to the person                             | `due`, `openFindings`                             |
| `drafts-to-approve`      | Scenarios and test cases in Pending review assigned to the person                 | `due`, `draftedFor` (its requirement or scenario) |
| `tests-to-run`           | The person's not-run tests in active runs                                         | `due`, `run`                                      |
| `ready-to-run-again`     | The person's blocked tests whose blocking defect closed                           | `run`, `blockedBy`, `blockedStep`                 |
| `retests`                | Fixed defects, or defects in Retest, waiting on the person                        | `fixedBy`, `retest` (the test case to run again)  |
| `defects-to-fix`         | With `fix`: defects assigned to the person that are Open, In progress or Reopened | none                                              |

#### `POST /projects/{p}/assignments` · Later

`manage`. My work, Assign work.

```json
{
  "items": [
    { "type": "requirement", "id": "REQ-023" },
    { "type": "defect", "id": "BUG-012" }
  ],
  "assigneeId": "maria-ayman",
  "due": "2026-12-01"
}
```

`type` is `requirement`, `scenario`, `test-case` or `defect`, and `due` may be `null`. Response `204`; the assignee is notified.

Errors: `422 validation` when an item doesn't exist, an item in Pending review goes to someone without `approve`, a defect goes to someone without `fix`, or a defect is already past fixing.

### Traceability

#### `GET /projects/{p}/traceability` · Core

`trace`. Traceability: the map, the requirement summary and Coverage gaps. Developers never get it.

Response `200`:

```json
{
  "requirements": [
    {
      "id": "REQ-014",
      "title": "Lock the account for 15 minutes after 5 failed logins",
      "text": "The system shall lock the account for 15 minutes after 5 consecutive failed logins.",
      "scenarios": [
        {
          "id": "SC-007",
          "title": "…",
          "status": "approved",
          "testCases": [
            {
              "id": "TC-031",
              "title": "…",
              "status": "approved",
              "lastResult": "failed",
              "lastRun": {
                "number": 12,
                "name": "Sprint 4 regression",
                "step": 3
              },
              "defects": [{ "id": "BUG-007", "title": "…", "status": "fixed" }]
            }
          ]
        }
      ]
    }
  ],
  "gaps": {
    "failedOrBlocked": [
      {
        "id": "TC-040",
        "title": "…",
        "result": "blocked",
        "blockedBy": { "id": "BUG-003", "title": "…", "status": "reopened" }
      }
    ],
    "scenariosWithoutTests": [
      { "id": "SC-002", "title": "Refuse an email that is already registered" }
    ],
    "notRun": [{ "id": "TC-046", "title": "…" }],
    "pendingRequirements": 5
  }
}
```

- `requirements` holds approved requirements only; pending ones can't be traced until they're approved.
- `lastRun` is the run that recorded `lastResult`, with `step`, the step that failed or was blocked (`null` when it passed or the step isn't known). It's `null` while the test case has never been run. The map uses it for the Test runs column ("Run 12", "Failed at step 3").
- **`gaps`:**
  - `failedOrBlocked`: approved test cases whose last result is Failed or Blocked
  - `scenariosWithoutTests`: approved scenarios with no test cases
  - `notRun`: approved test cases never run, or whose last result is Not run
  - `pendingRequirements`: how many requirements are still waiting for review

### Reports

#### `GET /projects/{p}/reports` · Core

`manage`. The Reports screen: the summary figures, Test results by run, Open defects by severity, AI suggestions and Team workload. Query: `period` is `active` (runs that are still active), `30d` (runs started in the last 30 days, the default) or `all`; it only changes `runs`. The screen opens on Last 30 days and always sends `period`.

```json
{
  "period": "30d",
  "requirements": { "total": 26, "approved": 21, "pending": 5 },
  "scenarioCoverage": { "covered": 7, "total": 21 },
  "testCaseCoverage": { "covered": 7, "total": 21 },
  "passRate": { "run": 12, "passed": 18, "ran": 22, "total": 34 },
  "openDefects": { "critical": 1, "high": 3, "medium": 2, "low": 1 },
  "runs": [{ "number": 12, "passed": 18, "failed": 3, "blocked": 1, "notRun": 12 }],
  "coverage": [
    {
      "requirement": { "id": "REQ-014", "title": "…" },
      "scenarios": 2,
      "testCases": 5,
      "passed": 4,
      "openDefects": 1
    }
  ],
  "ai": { "accepted": 34, "edited": 12, "rejected": 6 },
  "workload": [
    {
      "person": { "id": "batool-hani", "name": "Batool Hani" },
      "role": "qa-lead",
      "done": 11,
      "total": 19
    }
  ]
}
```

- **Coverage:** `scenarioCoverage` and `testCaseCoverage` count approved requirements that have at least one approved scenario or test case.
- **Pass rate:** `passRate` covers the current run and counts only tests that were run (`passed` out of `ran`).
- **The coverage table:** `coverage` has one row per approved requirement. `passed` counts its approved test cases whose last result is Passed, and `openDefects` counts the open defects reported from them.
- **Team workload:** `workload` lists every member. The screen leaves out people with nothing assigned and nothing done, so the backend doesn't need to filter them.
- **AI drafts:** `ai` counts what reviewers did with the AI's drafts:
  - accepted: approved with no edits
  - edited: approved after an edit or an accepted rewrite
  - rejected
- **Workload:** `workload` matches each member's workload on the Members screen.

#### `GET /projects/{p}/reports/export.csv` · Core

`manage`. Reports, Download CSV. Response `200` with `Content-Type: text/csv` and `Content-Disposition: attachment; filename="{projectId}-coverage.csv"`, holding the coverage table with one row per approved requirement, all of them, whatever the period:

```
Requirement,Title,Scenarios,Test cases,Passed,Open defects
REQ-014,Lock the account for 15 minutes after 5 failed logins,2,5,4,1
```

### Activity log

#### `GET /projects/{p}/activity` · Core

`manage`. The Activity log screen, which groups the entries by day and filters them by Person and Type. The dashboard doesn't call it: `GET /projects/{p}/dashboard` carries its own four latest entries in `activity`, for every member with `workspace`.

Query, all optional:

- `person`: a person ID, or `ai` for the AI's own entries.
- `type`: one of the types below.
- `limit`: how many entries to return, from 1 to 100. Defaults to 50; the screen asks for 50.
- `cursor`: the `nextCursor` of the page before. Show older activity sends it.

Response `200`: `{ "items": [ActivityEntry], "nextCursor": "act-…" }`, newest first. `nextCursor` is `null` on the last page. It's opaque to the frontend, which only sends it back with the same `person` and `type`.

Errors: `403` without `manage`, and `422 validation` for a `limit` outside 1 to 100 or a `cursor` the server doesn't know.

```json
{
  "id": "act-1",
  "at": "…",
  "actor": { "type": "person", "id": "qays-kaled", "name": "Qays Kaled" },
  "type": "defects",
  "action": "marked-fixed",
  "item": {
    "type": "defect",
    "id": "BUG-007",
    "title": "Account locks after 6 failed attempts instead of 5"
  },
  "count": null
}
```

- **`type`, the filter:** `srs`, `requirements`, `scenarios`, `test-cases`, `runs`, `defects`, `invalid` or `blocked`. There's no `ai` type: the AI's entries take the type of what they're about. An analysis (`analyzed`, `flagged`) is `srs`, scenario drafts are `scenarios`, and test-case drafts are `test-cases`, so `type=scenarios` finds them and `person=ai` finds all of them. The same goes for the dashboard's `activity`.
- **`action`, what happened:**
  - files and AI: `uploaded`, `analyzed`, `flagged`, `drafted`
  - review: `approved`, `rejected`, `edited`
  - runs: `started-run`, `passed`, `failed`, `blocked`
  - defects: `reported`, `started-fixing`, `marked-fixed`, `marked-invalid`, `retest-passed`, `retest-failed`, `reopened`
  - members: `joined`
- `item.type` may also be `file` (an uploaded SRS) or `run`. `count` is set when one entry covers several items ("AI analysis drafted 2 scenarios for REQ-014", "flagged 8 issues in SRS_v2.pdf", "approved 3 AI-drafted scenarios for REQ-019"). A generation job adds one `drafted` entry per requirement (or scenario) it drafted for, with that group's count.

### Search

#### `GET /projects/{p}/search` · Later

Any member. Search, and the search field in the top bar. Developers (`fix` without `workspace`) only get the defects assigned to them, and never requirements, scenarios or test cases.

Query, all optional:

- `q`: matches the ID or title, and a requirement's text.
- `type`: `requirement`, `scenario`, `test-case` or `defect`.
- `priority`: severity for defects.
- `status`: for requirements and scenarios, the review status (`pending-review`, `approved` or `rejected`); for test cases, the review status while it isn't approved, then the last result (`not-run`, `passed`, `failed` or `blocked`); for defects, the defect status.
- `assignee`: a person ID or `me`.

Response `200`: `{ "items": [SearchResult] }`.

```json
{
  "item": {
    "type": "test-case",
    "id": "TC-031",
    "title": "Lock the account after 5 consecutive failed logins"
  },
  "status": "failed",
  "priority": "high",
  "assignee": { "id": "batool-mahmoud", "name": "Batool Mahmoud" }
}
```

`status` is the review status for requirements, scenarios and test cases still in review, the last result for approved test cases, and the defect status for defects. Developers only find the defects assigned to them.

### Jobs

AI work (SRS analysis, one-requirement re-analysis, scenario generation and test-case generation) runs as a background job through n8n and the LLM. Starting one answers `202` with `{ "jobId": "…" }`; the frontend then polls `GET /jobs/{jobId}` until the status is `done`, `failed` or `cancelled`. A job keeps running if the person leaves the page; the analysis banner finds it again with `GET /projects/{p}/jobs?active=true`. SRS analysis adds AI drafts; re-analysis updates only the existing requirement's findings and suggested rewrite. Both preserve the requirement text and status.

```json
{
  "id": "job-…",
  "projectId": "e-commerce-portal-v2",
  "kind": "analysis",
  "status": "running",
  "step": 1,
  "steps": [
    {
      "label": "Reading 2 files",
      "detail": "22 pages, 4,870 words",
      "status": "done"
    },
    {
      "label": "Splitting them into requirements",
      "detail": null,
      "status": "running"
    },
    { "label": "Checking each one", "detail": null, "status": "waiting" },
    {
      "label": "Drafting suggested rewrites",
      "detail": null,
      "status": "waiting"
    }
  ],
  "progress": 0.35,
  "startedAt": "…",
  "finishedAt": null,
  "error": null,
  "files": ["SRS_v2.pdf", "NFR_addendum.docx"],
  "result": null
}
```

- `status` is `queued`, `running`, `done`, `failed` or `cancelled`. `step` is the index of the current step, and `progress` runs from 0 to 1.
- A step's `detail` is filled in once it's done. Its `status` is `waiting`, `running` or `done`.
- `error` is `{ "code", "message" }` when the job failed, written for people like any other error.
- `result` is `null` until the job is done. Its shape depends on `kind`:
  - `analysis` also has `files` (the uploaded file names, empty for typed requirements), and its result is `{ "requirements", "duplicates", "sections", "ambiguous", "missingInformation", "contradictions", "rewrites" }`, all counts. Repeated or already-existing normalized requirement text is retained as pending-review drafts; `duplicates` reports how many duplicate submissions were detected so reviewers can compare them before approval.
  - `scenario-generation` and `test-case-generation` also have `items` and are described with their endpoints, under Test scenarios and Test cases.

#### `GET /jobs/{jobId}` · Core

`workspace` in the job's project. The analysis page, the generation pages and the analysis banner. Response `200`: the job. Errors: `404` for a job that doesn't exist or isn't visible to the person.

#### `GET /projects/{p}/jobs` · Core with `active=true`

`workspace`. The banner under the top bar on every project page, for an analysis (people with `upload`) and for scenario or test-case generation (people with `approve`), and the generation pages when they're opened without a `job` in the URL. Query: `active=true` lists only queued and running jobs. Response `200`: `{ "items": [Job] }`, newest first.

#### `POST /jobs/{jobId}/cancel` · Later

The person who started it, or anyone who could start one (`upload` for an analysis, `approve` for generation). The generation pages, Cancel. The frontend already calls it against the mock; until the backend has it, Cancel shows the error in a toast and the job keeps running. Response `200`: the job, now `cancelled`; nothing it drafted is kept.

Errors: `409` when the job already finished.

## Changes

Additions to the contract after the first full version, newest first.
- **2027-01-01 · Defect evidence:** Fixed attachment streaming to prevent binary file corruption when serving images and videos. **Frontend change:** MP4 and WebM evidence now displays video frame thumbnails in `EvidenceChip.tsx`, while preserving the existing preview dialog and deletion confirmation. No changes to endpoint paths, permissions or response schemas.
- **2026-12-19 · `POST /projects/{p}/defects/draft`:** Implemented the AI-assisted defect draft endpoint using n8n, aligned the contract with the frontend, and enforced project defect reporting permissions.

- **2026-12-19 · Project settings, Danger zone:** `POST /projects/{p}/transfer` and `DELETE /projects/{p}` moved from Later to Core; Change project manager and Delete project call them. `GET /projects/{p}/settings` gains `counts` (`requirements`, `testCases`, `runs`, `defects`) for the delete dialog. **Backend change:** build both endpoints (they aren't in the backend yet), with `owner`, the request bodies, `204` answers and `422` messages above: the transfer makes the chosen member project manager and the caller a QA lead in one step; the delete removes everything in the project for everyone, only when `confirmName` matches the name exactly. Add `counts` to the GET settings response.

- **2026-12-19 · Project settings, Environments:** Project settings can add, rename and remove the environments that New test run and Run a test offer, saved as the whole list through `PATCH /projects/{p}/settings` `{ "environments": [...] }`. **Backend change:** accept `environments` in the PATCH: trim each name, require at least one, 1–80 characters each, no duplicates ignoring case (`422` with the messages above), and replace the stored list. Don't touch runs or results that recorded an environment that's no longer in the list; the frontend keeps showing it there.

- **2026-12-19 · Review rules apply across the app:** two new capabilities, `report` and `approve-all`. **Backend change:** add `report` for project managers, QA leads and QA engineers, but leave it out for QA engineers while "QA engineers can report defects" is off; add `approve-all` for project managers and QA leads, but leave it out for everyone while "Allow bulk approval" is off. Send both in `GET /session` memberships and `GET /projects/{p}/members`. The three approve-all endpoints check `approve-all` and return `403` while bulk approval is off; `POST /projects/{p}/defects` checks `report` (before validating the body). Until the backend sends the new capabilities, the frontend hides Report defect and Approve all.

- **2026-12-19 · Project settings, Review rules and AI analysis:** each switch, and Language of suggestions, saves on its own through `PATCH /projects/{p}/settings`. **Backend change:** treat `rules` and `ai` in the PATCH body as partial (merge the keys sent and keep the others, so `{ "rules": { "bulkApproval": false } }` leaves `engineersReportDefects` alone), and keep `rejectReason` `true`: don't let a PATCH turn it off.

- **2026-12-19 · Project settings, Details:** `PATCH /projects/{p}/settings` moved from Later to Core; Project settings saves the name and description with it. **Backend change:** build the endpoint for `name` and `description` now, with the same checks and messages as `POST /projects` (name 1–80 characters after trimming, description up to 240), and return the full settings. The rest of the body (rules, AI switches, language) follows with the review rules.

- **2026-12-19 · Report PDF:** Download PDF on Reports makes an A4 PDF in the browser from `GET /projects/{p}/reports`, so no PDF endpoint is needed. Documentation only: the backend doesn't need to change anything.

- **2026-12-19 · `GET /projects/{p}/reports/export.csv`:** moved to Core; Download CSV on Reports calls it and saves the file under the name in `Content-Disposition`. The backend implementation requires `manage`, returns UTF-8 CSV with `Content-Disposition: attachment; filename="{projectId}-coverage.csv"`, and uses the usual JSON error body on failure.

- **2026-12-18 · `GET /projects/{p}/reports`:** moved to Core; the Reports screen calls it. The `period` value `sprint` is now `active`, and the default is `30d`. **Backend change:** build this endpoint (it isn't in the backend yet), taking `period` as `active`, `30d` or `all`.

- **2026-12-18 · `GET /projects/{p}/activity`:** moved to Core; the Activity log screen calls it. **Backend change:** build this endpoint (it isn't in the backend yet), with `person`, `type`, `limit` (1 to 100, default 50) and `cursor`, answering `{ "items", "nextCursor" }`, `403` without `manage`, and `422 validation` for a bad `limit` or `cursor`.
- **2026-12-18 · Activity `type`:** `ai` is no longer a type. **Backend change:** store and return the AI's entries as `srs` (analysis), `scenarios` or `test-cases` (drafts), in this endpoint and in the dashboard's `activity`; the frontend now refuses `ai` there as a contract error. Log one `drafted` entry per requirement or scenario a generation job drafted for, with that group's `count`.
- **2026-12-18 · `PATCH /projects/{p}/members/{memberId}`:** moved to Core; the Members role picker calls it. **Backend change:** build this endpoint (it isn't in the backend yet). It needs `manage`, takes `role` (`qa-lead`, `qa-engineer` or `developer`), answers `204`, and answers `422 validation` (not `409` as this document said before) for the project manager's row or the person's own row.
- **2026-12-18 · Members:** the Members screen is built. It reads `GET /projects/{p}/members` (pending invitations show as Invited) and opens Invite people, which calls `POST /projects/{p}/invitations`. Documentation only: the backend doesn't need to change anything.
- **2026-12-11 · Steps run in order:** `PUT /projects/{p}/runs/{run}/tests/{tc}/result` refuses a step with a result after a `failed`, `blocked` or `not-run` step, with `422` and `fields["steps.N.result"]`. Before, only steps after a blocked step had to stay `not-run`.
- **2026-12-11 · Contract clarified:** no request or response shape changed. Search gives developers only their assigned defects, and its `status` values are listed per type. Run detail and Run a test list their `404`s. Assign on a defect lists `403` and `fields.assigneeId`. Typed requirements come back as `origin: "person"` with `confidence: null`, and can have findings. The dashboard's `attention` has a table of which fields each `kind` sets. Invitations name the Projects invite dialog as their screen, the activity log isn't called by the dashboard, and the Later endpoints whose screens aren't built yet say so. Run a test notes that unsaved step results stay in the browser.
- **2026-12-11 · Origin of scenarios and test cases:** `origin` on scenarios and test cases is always `ai`, since people can't create them, only generation jobs. The frontend refuses any other value as a contract error. Requirements keep `ai` or `person`.

- **2026-12-10 · Evidence moved into the defect report:** screenshots now belong only to a defect. `POST /projects/{p}/runs/{run}/tests/{tc}/evidence` and `DELETE /projects/{p}/runs/{run}/tests/{tc}/evidence/{id}` are gone, and so is `evidence` on a run's test. Report defect uploads each screenshot to the new Core endpoint `POST /projects/{p}/attachments` and sends the ids as `attachmentIds` with `POST /projects/{p}/defects`, which also gains `testData` (label/value rows copied from the test). A defect carries `testData`, shown in Details next to Environment, developers included.
- **2026-12-09 · Traceability:** `GET /projects/{p}/traceability` moved to Core, and each test case carries `lastRun` (`{ "number", "name", "step" }` or `null`) for the Test runs column of the map.
- **2026-12-09 · Defect detail:** `POST /projects/{p}/defects/{id}/assign` moved to Core for Change next to Assigned developer. Lifecycle actions and `assign` are held until their Undo toast closes, then sent in order with `keepalive`; the contract itself is unchanged.
- **2026-12-07 · Run a test, Evidence:** attachments gained `url` (`string | null`) for thumbnails, and `DELETE /projects/{p}/runs/{run}/tests/{tc}/evidence/{id}` (Later) removes a screenshot from a test.
- **2026-12-07 · Run a test:** a blocked result with the reason `other` now needs `details` (`fields["blocked.details"]`), as the Details field says on Run a test.
- **2026-12-07 · New test run:** `GET /projects/{p}/settings` moved to Core, so New test run can offer the project's `environments`. Saving settings stays Later.
- **2026-12-07 · Test runs:** `PATCH /projects/{p}/runs/{run}` (close a run) and `PATCH /projects/{p}/runs/{run}/entries/{tc}` (reassign a test) moved to Core, for Close run and the Assigned to select on Test runs.
- **2026-12-04 · Edit test case:** `PATCH /projects/{p}/test-cases/{id}/priority` moved to Core for the Priority field in Edit on Test cases, shown to people with `approve`.
- **2026-12-04 · Add to run:** `POST /projects/{p}/runs/{run}/entries` was added (Core), so anyone with `test` can add approved test cases to an active run from Test cases. Creating and closing runs stays with `manage`.
- **2026-12-04 · Run history:** each entry in a test case's `runs` carries `ranBy` (`{ "id", "name" }`, or `null` while it isn't run yet), for the name in Run history on Test cases.
- **2026-12-04 · Test case review:** `POST /projects/{p}/test-cases/{id}/return-to-review` was added (Core) for Undo and Return to review on Test cases, and `POST /projects/{p}/test-cases/approve-all` moved to Core for Approve all pending.
- **2026-12-02 · Scenario detail:** each test case in `GET /projects/{p}/scenarios/{id}` carries `lastRun` (`{ "number", "step" }` or `null`) and `defects`, for "Failed at step 3 in Run 12" and the defects on Along the line. `PATCH /projects/{p}/scenarios/{id}/priority` moved to Core for the Priority field in Edit.
- **2026-12-02 · Scenario review:** `POST /projects/{p}/scenarios/{id}/return-to-review` was added (Core) for Undo on the Test scenarios list, and `POST /projects/{p}/scenarios/approve-all` moved to Core for Approve all pending.
- **2026-12-02 · Scenario generation:** `GET /projects/{p}/jobs?active=true` also feeds the banner for scenario and test-case generation, shown to people with `approve`: "Drafting test scenarios, 9 of 21 requirements read", then "9 scenario drafts are ready for review" with a Review link. `GET /projects/{p}/scenarios` is also read on Requirements to count the approved requirements without scenarios. `POST /jobs/{id}/cancel` stays Later; the generation pages' Cancel uses it in the mock.
- **2026-12-02 · `POST /projects/{p}/requirements/approve-all`:** moved to Core. Requirements uses it for Approve all without findings.
- **2026-12-02 · `POST /projects/{p}/requirements/{id}/reanalyze`:** added as a Core endpoint. Re-analyze on the review panel starts an analysis job for one requirement, dispatches WF-02, and refreshes its findings and suggested rewrite through the authenticated callback.
- **2026-12-02 · `POST /projects/{p}/requirements/{id}/accept-rewrite`:** takes an optional `{ "text" }`, the rewrite as edited before accepting it. It moved to Core with `return-to-review` and `findings/{n}/resolve`, which the review panel uses for Undo, Return to review and Resolve.
- **2026-12-02 · `GET /projects/{p}/requirements/{id}`:** the requirement carries `original` (the first text, once it has changed), `addedBy` and `addedAt` (who added it and when), and each finding carries `phrase` (the words in the text it's about). The review panel uses them for the "Original text" line, the "Uploaded by" line and the numbered highlights.
- **2026-12-02 · `PATCH /projects/{p}/requirements/{id}`:** needs `approve` instead of `edit`. Only QA leads and project managers edit requirements; a QA engineer is read-only on them and gets `403`.
- **2026-11-29 · `GET /session` and `PATCH /account/profile`:** the user carries `firstName` and `lastName` next to `name`, so Account settings can edit each without guessing where a name splits.
- **2026-11-27 · `GET /projects/{p}/my-work`:** Ready to run again items carry `blockedStep`, the number of the step that was blocked, so the screen can say "BUG-003 is closed, so step 2 isn't blocked any more". It is `null` in every other group.
- **2026-11-27 · `GET /projects/{p}/members`:** each member has `capabilities`, for everyone with `workspace`. Assign work offers only people who can do the picked work: `approve` for items in Pending review, `fix` for defects, `test` for test cases. Invited people have none.
- **2026-11-26 · Password reset:** `GET /auth/reset-password/{token}` and `POST /auth/reset-password` were added (Core).

## ## Open questions for the backend

1. **Should the project manager get `fix`?** Resolved: yes. The project manager holds every permission, so in a solo project they can take a defect through its whole lifecycle. A developer still acts only on defects assigned to them, and so does a project manager acting with `fix`.

   **Backend answer:** Yes. The project manager has all capabilities, subject to project review rules, including `fix`. Both developers and project managers performing fix actions must be assigned to the defect.

2. **Cookie session or bearer token?** The frontend assumes a cookie session: every request is sent with `credentials: 'include'`, and sign-in sets the cookie. If the backend issues a bearer token instead, only `frontend/src/lib/api-client.ts` changes, to store the token and send an `Authorization` header.

   **Backend answer:** Cookie-based authentication is implemented using PHP sessions. The frontend should continue sending requests with `credentials: 'include'`. No bearer token is required.

3. **Paging.** Resolved: the activity log pages with `limit`, `cursor` and `nextCursor` (see `GET /projects/{p}/activity`). Other lists still come back whole, wrapped as `{ "items": [...] }`, and can take the same params later without breaking their shape.

   **Backend answer:** Cursor-based pagination is implemented for the activity log. Other list endpoints continue to return complete collections.

4. **Report PDFs.** Resolved: Download PDF on Reports builds the PDF in the browser from `GET /projects/{p}/reports` (same `period`), so there's no `export.pdf` endpoint for the backend to build.

   **Backend answer:** CSV export is implemented through `GET /projects/{p}/reports/export.csv`. PDF generation remains frontend-side. No backend PDF endpoint is required.

5. **Defect drafts.** Resolved: `POST /projects/{p}/defects/draft` is a Core endpoint for generating an editable, non-persisted draft from a failed test step. It requires `report`; the request, response and implementation are documented under Defects.

   **Backend answer:** Implemented using n8n for AI-assisted defect generation. The endpoint requires `report` and accepts a source containing the run number, test case ID and failed step number, together with an optional `actualNote`. It returns an editable AI-generated defect draft without persisting it. The complete request and response are documented in the Defects section.
