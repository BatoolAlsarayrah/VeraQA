# VeraQA Backend

## Requirements

- PHP 8.1 or newer
- Apache with mod_rewrite enabled
- MySQL 8.0
- XAMPP or an equivalent local development environment

## Installation

1. Copy the `backend` folder into XAMPP's `htdocs` directory and rename it to `veraqa-backend`.
2. Create a MySQL database named `graduationproject`.
3. Import `database/graduationproject.sql` into the database.
4. Copy `config/database.example.php` to `config/database.php`.
5. Configure your local MySQL credentials in `database.php`.
6. Start Apache and MySQL.

## Frontend Configuration

Set the following variables in the frontend `.env` file:

```env
VITE_API_MODE=live
VITE_API_BASE_URL=http://localhost/veraqa-backend
```

## Test Accounts

| Email | Password |
|---|---|
| test@example.com | test12345 |
| test2@example.com | test12345 |
| test3@example.com | test12345 |

The database includes existing demonstration projects, requirements, scenarios, test cases, test runs and defects.

All seeded accounts use the same development password. Do not use this database in production.

## Development Status

- 76 of 89 API endpoints implemented.
- Core endpoints implemented and individually tested with limited coverage.
- Comprehensive frontend integration testing pending.
- Password reset emails currently saved as local text files.
- Real email delivery pending.
- Reports, activity log and additional management endpoints pending.
- Automated analysis and generation processing pending.
- Existing SRS file references have been removed from the shared database.

## Storage

Uploaded SRS files and simulated emails are stored outside the web root in the `vera-qa-storage` directory when using the recommended XAMPP installation.

The storage location can be overridden using the `VERAQA_STORAGE_DIR` environment variable.