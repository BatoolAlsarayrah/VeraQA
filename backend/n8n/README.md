# n8n integration for VeraQA

This repository currently contains the React frontend only. The PHP backend described in the root README is not present yet, so these exports are **integration inputs**, not a running backend or a live connection. Keep n8n calls server-side; never call the webhook from the browser or expose `callbackToken`, n8n credentials, or webhook URLs in `VITE_*` variables.

## Workflow exports

This package includes the supported v3 app workflows, the stable WF-06 dependency called by WF-01, and the standalone WF-07 draft flow:

| Workflow | n8n webhook path | Use with this app |
|---|---|---|
| WF-01 v3 | `POST /webhook/qa-agent/v3/analysis` | Yes — PDF/DOCX/TXT extraction and typed requirements; start an `analysis` job. |
| WF-02 v3 | `POST /webhook/qa-agent/v3/reanalyze` | Yes — re-check one unapproved requirement; start an `analysis` job and update that requirement's findings/rewrite. |
| WF-03 v3 | `POST /webhook/qa-agent/v3/scenarios` | Yes — generate scenario drafts for approved requirements; start a `scenario-generation` job. |
| WF-04 v3 | `POST /webhook/qa-agent/v3/test-cases` | Yes — generate test-case drafts for approved scenarios; start a `test-case-generation` job. |
| WF-06 | `POST /webhook/qa-agent/v1/detect-duplicates` | Internal dependency — WF-01 calls this to detect duplicates and contradictions. It has no direct frontend route. |
| WF-07 v3 | `POST /webhook/qa-agent/v3/defect-draft` | Not wired: the current frontend API contract has no AI defect-draft endpoint. Do not expose it until the contract and UI feature are added. |

All exports are inactive on import. Add n8n credentials, verify webhook and callback access, then activate the supported workflows. WF-01 calls WF-06 over HTTP at `http://localhost:5678/webhook/qa-agent/v1/detect-duplicates`; change the host if the n8n runtime cannot reach itself at that address.

## Required server flow

The frontend already calls the documented application API (`API.md`) and expects cookie-authenticated requests. Its job mutations return `{ "jobId": "…" }`, and `GET /jobs/{jobId}` must return the discriminated `Job` shape in `API.md#jobs`. Implement the following on the PHP backend; do not change the frontend to talk directly to n8n:

1. Authenticate the request, check membership/capability, validate it, create and persist a queued job and an unpredictable callback token. Reject concurrent project analyses with `409`.
2. Build the workflow payload from database records, not untrusted client-supplied project records. Include `jobId`, `projectId`, `language`, `callbackUrl` (an externally reachable HTTPS URL for the backend callback), and `callbackToken`.
3. POST to the configured internal n8n webhook. For WF-01, extract uploaded files to `{ documents: [{ file, pages: [{ page, text }] }] }`; typed input is the same structure with an empty `file`. Include project AI settings under `ai`. For WF-02 include `requirement` plus project context in `others`; for WF-03 include approved, not-yet-covered `requirements`; for WF-04 include approved, not-yet-covered `scenarios`. Match the workflow validators in their JSON exports.
4. Require the webhook acceptance response (`accepted: true`) before returning `202 { jobId }`. If n8n cannot accept the job, persist a terminal failure and return the application's standard error envelope.
5. Implement the callback route at the exact `callbackUrl` and verify `Authorization: Bearer <callbackToken>` using a constant-time comparison. Accept `progress`, `done`, and `failed` callbacks idempotently. Store the callback result and job progress transactionally; callback tokens must never be returned in API responses or logs.
6. On `done`, map the standard `callback.result` fields into the application's normalized entities and save them as AI drafts (`pending-review`), preserving approved records. Ignore the additional `callback.result.ui` block: it targets a different static prototype and is not the VeraQA React API contract. Map temporary IDs to project IDs and remap every relationship (`related`, `requirementId`, `scenarioId`, etc.) before persistence.
7. Return only the frontend's schema: job `kind` must be `analysis`, `scenario-generation`, or `test-case-generation`; `status` must be one of `queued`, `running`, `done`, `failed`, `cancelled`; include `startedAt`, nullable `finishedAt`, `steps`, `progress`, `error`, and the kind-specific result. For `GET /projects/{p}/jobs?active=true`, return `{ items: [...] }` and only active jobs.

## Important compatibility note

The v3 workflows add `result.ui` for `qa-agent1` static pages but retain the standard result fields needed by this application's backend. Do not substitute the `ui` structures (`vera.requirements/1.0`, `vera.scenarios/1.0`, etc.) for the API types in `frontend/src/types/`. The frontend validates responses with Zod and will reject mismatched shapes.

The root `API.md` is authoritative for permissions, endpoint paths, validation, and response schemas. After the backend exists, configure `frontend/.env` with `VITE_API_MODE=live` and the backend origin in `VITE_API_BASE_URL`, then verify credentialed CORS and run the integration checklist below.

## Integration checklist

- Import WF-01 through WF-04 and WF-06, then verify the webhook paths and WF-01-to-WF-06 call. Configure workflow credentials in n8n itself. Keep WF-07 inactive until its app API and UI feature exist.
- Configure the backend with private `N8N_BASE_URL` and `N8N_WEBHOOK_TOKEN` (if webhook auth is enabled), and an externally reachable `PUBLIC_API_BASE_URL` for callbacks. Never put these in frontend `.env`.
- Verify callback reachability from the n8n host and HTTPS/TLS validity.
- Test typed analysis, uploaded SRS, re-analysis, scenario generation, and test-case generation through the app API. Check `202`, progress polling, terminal result schemas, persisted drafts, relation IDs, and failure callbacks.
- Confirm repeated callbacks do not duplicate drafts, and that approved data is never overwritten.
- Configure exact-origin credentialed CORS for the frontend, and verify no browser network request goes directly to n8n.

Until the backend team adds `backend/`, the app remains on its mock API by design; the n8n exports alone do not make `VITE_API_MODE=live` functional.

For the backend engineer, see the Arabic route-by-route implementation brief in [`BACKEND_HANDOFF_AR.md`](BACKEND_HANDOFF_AR.md).
