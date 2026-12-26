# VeraQA

VeraQA is an AI-supported web system for software quality assurance. Teams can manage requirements, review AI-drafted scenarios and test cases, run tests manually, report defects, and trace defects back to requirements.

## Run the complete project with Docker (recommended)

This is the quickest, reproducible setup for a fresh clone. It starts the React frontend, PHP API, MySQL database, and n8n workflow service together.

### Requirements

- Git
- Docker Desktop (Windows/macOS) or Docker Engine with the Docker Compose plugin (Linux)
- At least 4 GB of free memory recommended for the containers

### Start

```bash
git clone <repository-url>
cd <repository-folder>
cp .env.docker.example .env
docker compose up --build -d
```

On Windows PowerShell, use `Copy-Item .env.docker.example .env` instead of `cp`. Open [http://localhost:5173](http://localhost:5173) when the containers are ready. The n8n editor is at [http://localhost:5678](http://localhost:5678); create its local owner account the first time you open it.

The first startup can take a few minutes while Docker downloads images and builds the frontend and backend. MySQL imports the development schema and seed data automatically the first time the database volume is created. No local Node.js, PHP, Apache, or MySQL installation is needed for this Docker workflow.

### Useful commands

```bash
docker compose ps                 # check service status
docker compose logs -f             # follow all service logs
docker compose logs -f backend db  # inspect API/database startup
docker compose down                # stop services; keep database and n8n data
docker compose up -d                # start them again
```

To reset the local database and n8n state and re-import the seed database, run `docker compose down -v` before starting again. **This permanently deletes the data stored in those Docker volumes.**

### Local settings

`.env.docker.example` supplies development-only defaults so the stack can start locally. Before sharing the project or exposing services to a network, copy the example to `.env` and replace `MYSQL_ROOT_PASSWORD` and `N8N_ENCRYPTION_KEY` with private values. Never commit `.env`; it is excluded by `.gitignore`. Keep the default ports unless they are already in use; otherwise set `VERAQA_PORT` and/or `N8N_PORT` in `.env`.

This compose setup is for local development and demonstration, not production deployment. It uses development credentials/settings and does not configure TLS, production secrets management, or hardened public access controls.

## Frontend-only development

To work on the frontend without the PHP/MySQL services, install Node.js 24 (or a compatible Node.js version as declared in `frontend/package.json`) and run:

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

The development frontend uses the mock API by default. For frontend scripts, run `npm run build`, `npm run lint`, `npm run typecheck`, or `npm run test` from `frontend/`.

## Project layout

| Path                             | Contents                                                      |
| -------------------------------- | ------------------------------------------------------------- |
| `frontend/`                      | React 19, TypeScript, and Vite application                    |
| `backend/`                       | PHP API, Dockerfile, and n8n workflows                        |
| `database/graduationproject.sql` | Development schema and seed data used on first Docker startup |
| `docker-compose.yml`             | Local multi-service stack                                     |
| `API.md`                         | API contract and frontend integration notes                   |
| `INSTALLATION.md`                | Concise setup and troubleshooting guide                       |

Uploaded files and database state live in Docker volumes, not in the repository. The SQL seed is for development/demo use only.
