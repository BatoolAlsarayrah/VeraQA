# n8n integration for VeraQA

This repository contains the React frontend, PHP API, MySQL schema and n8n workflow exports. The frontend must call the VeraQA API; it must never call n8n directly or expose callback tokens, n8n credentials, or webhook URLs in `VITE_*` variables.

## Workflow exports and PHP wiring

| Workflow | n8n webhook path | Current PHP integration |
|---|---|---|
| WF-01 v3 | `POST /webhook/qa-agent/v3/analysis` | Wired for typed and uploaded SRS analysis. |
| WF-02 v3 | `POST /webhook/qa-agent/v3/reanalyze` | Wired for one-requirement re-analysis; project language and AI checks are read from MySQL, and authenticated callbacks replace only that requirement's findings and suggested rewrite. |
| WF-03 v3 | `POST /webhook/qa-agent/v3/scenarios` | Wired for approved requirements without scenarios; authenticated callbacks persist scenario drafts for review. |
| WF-04 v3 | `POST /webhook/qa-agent/v3/test-cases` | Wired for approved scenarios that do not already have test cases. Results are saved as `pending-review` drafts. |
| WF-06 | `POST /webhook/qa-agent/v1/detect-duplicates` | Internal dependency called by WF-01. |
| WF-07 v3 | `POST /webhook/qa-agent/v3/defect-draft` | Wired from failed- and blocked-test report forms through the authenticated project API; returns an editable, non-persisted draft. |

WF-01 calls WF-06 over HTTP. In this Docker Compose setup, services reach one another by service name. Change the host in WF-01 if the n8n runtime cannot reach its own webhook at `http://localhost:5678`.

## Local Docker setup

The Compose environment sets the backend-to-n8n URL to `http://n8n:5678` and the callback base URL to `http://backend`. These names are resolvable from containers on the Compose network; do not replace them with `localhost` for container-to-container traffic.

The n8n startup script imports workflow JSON files on first initialization. Imported workflows are inactive. Open <http://localhost:5678>, configure the credential required by the workflows, then activate the webhook workflows WF-01, WF-02, WF-03 v3, WF-04 v3, WF-06 and WF-07 v3. WF-03, WF-04 and WF-07 use the n8n Groq Chat Model node; create a Groq API credential in n8n and select it for those nodes. WF-06 must be active because WF-01 calls its webhook. Never paste the API key into this repository or into frontend environment variables.

To exercise WF-03, use a project with at least one approved requirement that has no scenarios. Then approve the generated scenario drafts and start WF-04 from an approved scenario with no test case. The bundled SQL seed has two approved scenarios, each already linked to test cases; to test WF-04 locally, this optional fixture inserts `SC-003` under the sample `Test Project` without deleting or altering existing records:

```powershell
Get-Content .\backend\n8n\WF-04-local-test-fixture.sql -Raw | docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" graduationproject'
```

Apply the PHP changes, then rebuild and start the app containers:

```powershell
docker compose up --build -d backend frontend
# In another PowerShell window, observe the dispatch and callback:
docker compose logs -f backend n8n
```

Open the frontend at <http://localhost:5173>. Start scenario generation from approved requirements without scenarios, approve the generated scenario drafts, then start test-case generation from approved scenarios without cases. The PHP API dispatches each job to its n8n webhook, receives authenticated progress/result callbacks, and saves results as pending-review drafts with permanent `SC-###` and `TC-###` IDs and their parent links. Each job should reach `done`, and drafts should appear in the corresponding review queues. In local Compose, `http://backend/api/n8n/callback` is the intended callback URL. The `GET /jobs/{jobId}` response should conform to `API.md` and contain permanent VeraQA IDs in `result.groups`.

## Security and result contract

Keep n8n credentials and callback tokens server-side. The backend creates a cryptographically random callback token per job, stores only its SHA-256 hash, sends the token to n8n, and validates callbacks with a constant-time comparison. Do not log or return the raw token. HTTPS is required when callbacks cross an untrusted network; HTTP is only appropriate on the isolated local Compose network.

WF-04's `callback.result` contains the standard result fields and internal draft data. The PHP callback maps those drafts into the database and returns only the frontend API contract: `drafted`, `read`, `covered`, `needsTestData`, and `groups`. Ignore `callback.result.ui`, which belongs to a separate static prototype. Map temporary IDs to permanent project IDs and preserve links to the existing scenario and requirement.

The authoritative API contract for endpoint permissions, job shapes, and result fields is in the root `API.md`. WF-02 is dispatched by `POST /projects/{p}/requirements/{id}/reanalyze`; it receives the project's saved language and AI checks and returns only the target requirement's updated findings and suggested rewrite. The callback preserves its text and status and ignores the workflow's prototype-only `result.ui` field.
