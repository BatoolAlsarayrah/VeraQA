# VeraQA — Local Installation Guide

This guide explains how to run VeraQA locally on Windows using React, PHP, Apache and MySQL.

## 1. Prerequisites

Install the following software:

- [Git](https://git-scm.com/downloads)
- [XAMPP](https://www.apachefriends.org/download.html) with PHP 8.1 or newer
- [MySQL Server 8.0](https://dev.mysql.com/downloads/mysql/8.0.html)
- [MySQL Workbench](https://dev.mysql.com/downloads/workbench/)
- [Node.js LTS](https://nodejs.org/)
- [Visual Studio Code](https://code.visualstudio.com/) (optional)

Use standalone MySQL 8.0 rather than the MariaDB bundled with XAMPP to avoid SQL compatibility issues.

## 2. Download the project

Open Command Prompt in your preferred development directory:

```cmd
git clone -b backend-core https://github.com/BatoolAlsarayrah/VeraQA.git
cd VeraQA
```

If the repository is private, authenticate with a GitHub account that has access.

The `backend-core` branch contains the backend and development database. The main branch has not been merged with it yet.

```text
VeraQA/
├── backend/
│   ├── api/
│   ├── config/
│   ├── api.php
│   ├── .htaccess
│   └── README.md
├── database/
│   └── graduationproject.sql
├── frontend/
├── API.md
└── README.md
```

## 3. Import the database

1. Start the standalone MySQL Server service if it is not already running.
2. Open MySQL Workbench and connect to your local server.
3. Open a SQL tab and execute:

   ```sql
   CREATE DATABASE graduationproject;
   ```

4. Open **Server → Data Import**.
5. Select **Import from Self-Contained File** and browse to `VeraQA/database/graduationproject.sql`.
6. Select `graduationproject` as the default target schema.
7. Click **Start Import** and refresh the Schemas panel.

The imported database should contain 26 tables and demonstration data. Use a fresh database; do not import over an existing working database without backing it up.

## 4. Configure the PHP backend

Copy the entire `backend` folder into XAMPP's `htdocs` directory and rename the copy to `veraqa-backend`. For a default XAMPP installation, the result should be:

```text
C:\xampp\htdocs\veraqa-backend\
```

Adjust the drive and directory if XAMPP is installed elsewhere. Ensure the `.htaccess` file is included.

Inside the copied backend's `config` folder, duplicate `database.example.php` and name the duplicate `database.php`. Edit the duplicate with your local database credentials.

| Setting | Value |
| --- | --- |
| Host | localhost |
| Database | graduationproject |
| Username | Your MySQL username (usually root) |
| Password | Your local MySQL password |
| Port | 3306 (default) |
| Character set | utf8mb4 |

Do not commit `database.php` or share your database password.

## 5. Start and verify the backend

Open the XAMPP Control Panel and start **Apache**. Keep standalone MySQL Server running. Do not start XAMPP's MySQL module as well, because both servers may use port 3306.

Open <http://localhost/veraqa-backend/api/session> in your browser. A JSON response indicating that you are not authenticated is expected before signing in. An Apache 404 page or database connection error indicates a setup problem.

Apache must have `mod_rewrite` enabled and permit the backend's `.htaccess` rewrite rules.

## 6. Configure the frontend

Open Command Prompt in the cloned repository's `frontend` folder:

```cmd
cd frontend
npm install
notepad .env
```

Add or update these variables in `.env` (preserve any other required settings):

```env
VITE_API_MODE=live
VITE_API_BASE_URL=http://localhost/veraqa-backend
```

Save the file and ensure its name is `.env`, not `.env.txt`.

## 7. Run VeraQA

From the frontend directory, run:

```cmd
npm run dev
```

Open <http://localhost:5173> in your browser. Keep the terminal running. Use port 5173 because the backend's current CORS configuration expects that origin. If Vite selects another port, stop the process occupying port 5173 and restart Vite.

## 8. Test accounts

| Email | Password |
| --- | --- |
| test@example.com | test12345 |
| test2@example.com | test12345 |
| test3@example.com | test12345 |

Use `test@example.com` to explore the existing demonstration projects. You can also register a new account.

These credentials and the seeded database are for local development only, not production.

## 9. Running VeraQA again

After the initial setup, you only need to:

1. Ensure MySQL Server is running.
2. Start Apache in XAMPP.
3. Open CMD in the frontend directory and run `npm run dev`.
4. Visit <http://localhost:5173>.

## 10. Updating your local copy

From the cloned repository, run `git pull` while on `backend-core`. If you have local changes, review them before pulling. Copy updated backend source files into the XAMPP backend directory, preserving your local `config/database.php`. Run `npm install` again if frontend dependencies changed. Do not reimport the development database over your existing data unless you intentionally want to reset it.

## Troubleshooting

| Problem | Solution |
| --- | --- |
| Database connection failed | Check MySQL service and credentials in `config/database.php`. |
| Port 3306 already in use | Run only one MySQL server. |
| Apache 404 | Verify the backend directory name, `.htaccess`, `mod_rewrite` and Apache override settings. |
| CORS error | Use exactly `http://localhost:5173` for the frontend. |
| Frontend uses mock data | Check `.env` and restart Vite. |
| npm is not recognized | Install Node.js and reopen CMD. |
| Unknown SQL collation | Use MySQL 8.0 rather than MariaDB. |
| Password reset email not received | Email delivery is currently simulated using local text files. |

## Storage and development status

Uploaded SRS files and simulated emails are stored outside the web root in `vera-qa-storage` under the recommended XAMPP installation. The storage directory can be overridden with the `VERAQA_STORAGE_DIR` environment variable. Original uploaded SRS files are not included in the shared database export.

At the time of this guide, 76 of 89 API endpoints have been implemented and subjected to limited endpoint testing. Real email delivery, comprehensive frontend integration testing, the remaining 13 endpoints and automated analysis/generation processing are pending.

A completely fresh installation from the published branch has not yet been independently verified. This guide reflects the existing development environment.
