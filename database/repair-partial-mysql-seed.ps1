$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$dumpPath = Join-Path $PSScriptRoot 'graduationproject.sql'
$migrationPath = Join-Path $PSScriptRoot 'migrations/20261228_defect_description_priority.sql'
$expectedTables = @(
  'activity_logs',
  'approved_specifications',
  'declined_specifications',
  'defect_attachments',
  'defect_notes',
  'defect_retests',
  'defects'
)

Push-Location $projectRoot
$previousOutputEncoding = $OutputEncoding
try {
  $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
  $tablesOutput = 'SHOW TABLES;' | & docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" graduationproject'
  if ($LASTEXITCODE -ne 0) {
    throw 'Could not read the current database tables.'
  }

  $currentTables = @(
    $tablesOutput |
      ForEach-Object { $_.Trim() } |
      Where-Object { $_ -and $_ -ne 'Tables_in_graduationproject' }
  )
  $dump = Get-Content -LiteralPath $dumpPath -Raw -Encoding UTF8
  $marker = '-- Table structure for table `invitations`'
  $start = $dump.IndexOf($marker, [System.StringComparison]::Ordinal)
  if ($start -lt 0) {
    throw 'Could not find the invitations section in graduationproject.sql.'
  }

  $seedTables = @(
    [regex]::Matches($dump, '(?m)^CREATE TABLE `([^`]+)`') |
      ForEach-Object { $_.Groups[1].Value }
  )
  $isPartialImport = $currentTables.Count -eq $expectedTables.Count -and
    @($currentTables | Where-Object { $_ -notin $expectedTables }).Count -eq 0
  # Existing deployments may have application tables that are not part of the seed dump.
  # Treat the seed as complete when every seeded table exists, while preserving extra tables.
  $isCompleteImport = @($seedTables | Where-Object { $_ -notin $currentTables }).Count -eq 0

  if ($isPartialImport) {
    $sessionSetup = @'
SET NAMES utf8mb4;
SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT;
SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS;
SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION;
SET @OLD_TIME_ZONE=@@TIME_ZONE;
SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS;
SET @OLD_SQL_MODE=@@SQL_MODE;
SET @OLD_SQL_NOTES=@@SQL_NOTES;
SET FOREIGN_KEY_CHECKS=0;
'@
    $remainingSql = $sessionSetup + "`r`n" + $dump.Substring($start) + "`r`nSET FOREIGN_KEY_CHECKS=1;`r`n"
    $remainingSql | & docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" graduationproject'
    if ($LASTEXITCODE -ne 0) {
      throw 'Importing the missing tables failed. Existing first seven tables were left in place.'
    }
  } elseif ($isCompleteImport) {
    Write-Output 'All seed tables are already present; skipping the seed import.'
  } else {
    throw "Database is not in the known partial or complete import state. Found: $($currentTables -join ', ')"
  }

  $columnsOutput = 'SHOW COLUMNS FROM defects;' | & docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql --batch --skip-column-names -u"$MYSQL_USER" graduationproject'
  if ($LASTEXITCODE -ne 0) {
    throw 'Could not check the defects table columns.'
  }
  $hasDescription = @($columnsOutput | Where-Object { $_ -match '^description\t' }).Count -gt 0
  $hasPriority = @($columnsOutput | Where-Object { $_ -match '^priority\t' }).Count -gt 0

  if (-not $hasDescription -and -not $hasPriority) {
    (Get-Content -LiteralPath $migrationPath -Raw) | & docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" graduationproject'
    if ($LASTEXITCODE -ne 0) {
      throw 'Applying the defect fields migration failed.'
    }
  } elseif (-not $hasDescription) {
    @'
ALTER TABLE defects ADD COLUMN description TEXT NULL AFTER title;
UPDATE defects SET description = CASE WHEN actual <> '' THEN actual ELSE title END WHERE description IS NULL OR description = '';
ALTER TABLE defects MODIFY COLUMN description TEXT NOT NULL;
'@ | & docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" graduationproject'
    if ($LASTEXITCODE -ne 0) {
      throw 'Adding the defects description column failed.'
    }
  } elseif (-not $hasPriority) {
    "ALTER TABLE defects ADD COLUMN priority ENUM('critical', 'high', 'medium', 'low') NOT NULL DEFAULT 'medium' AFTER severity;" | & docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" graduationproject'
    if ($LASTEXITCODE -ne 0) {
      throw 'Adding the defects priority column failed.'
    }
  }

  $finalTables = 'SHOW TABLES;' | & docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" graduationproject'
  if ($LASTEXITCODE -ne 0 -or $finalTables -notcontains 'users') {
    throw 'The import finished without confirming the users table.'
  }

  Write-Output 'Database repair completed. The users table and the remaining seed tables are present.'
} finally {
  $OutputEncoding = $previousOutputEncoding
  Pop-Location
}
