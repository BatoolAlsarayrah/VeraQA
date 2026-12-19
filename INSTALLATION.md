# VeraQA — Installation and Troubleshooting

Use Docker Compose to run the complete application consistently on Windows, macOS, or Linux. The detailed overview is in [README.md](README.md).

## First run

1. Install Git and Docker Desktop, or Docker Engine with the Compose plugin.
2. Clone the repository and enter its directory:

   ```bash
   git clone <repository-url>
   cd <repository-folder>
   ```

3. Create a local environment file:

   ```bash
   cp .env.docker.example .env
   ```

   In Windows PowerShell, use `Copy-Item .env.docker.example .env`.

4. Start the stack:

   ```bash
   docker compose up --build -d
   ```

5. Open `http://localhost:5173`. The n8n editor runs at `http://localhost:5678`.

The initial build and database import may take several minutes. The database seed is imported only when the MySQL data volume is first created.

## Verify or stop the services

```bash
docker compose ps
docker compose logs -f
docker compose down
```

`docker compose down` preserves the database and n8n data. To intentionally erase both and recreate the seeded database, use `docker compose down -v`; this deletes the data in those volumes.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Docker command is not found | Install/start Docker Desktop or install Docker Engine and its Compose plugin. |
| Port 5173 or 5678 is already in use | Change `VERAQA_PORT` or `N8N_PORT` in `.env`, then recreate the services with `docker compose up -d`. |
| Frontend opens but API requests fail | Run `docker compose ps` and `docker compose logs -f backend db`; wait for the database health check and API startup. |
| Database changes do not appear after editing the SQL seed | The seed runs only on a new MySQL volume. Back up anything you need, then use `docker compose down -v` to reset the development database. |
| n8n reports an encryption-key error | Set `N8N_ENCRYPTION_KEY` in `.env` to a stable private value (at least 32 characters), then restart the n8n service. Do not change it after storing n8n credentials unless you understand the impact. |
| Frontend build fails | Check `docker compose logs frontend` and confirm Docker has internet access to download the base images and npm packages. |

## Local secrets and data

The `.env` file and runtime database/uploads are local-only. `.env` is ignored by Git. Do not commit real passwords, API keys, personal uploads, runtime database files, or database backups. The committed SQL seed is development/demo data and should not be used as a production database.
