$ErrorActionPreference = 'Stop'

$databaseId = docker compose ps -q db | Select-Object -First 1
if ($databaseId) { $databaseId = $databaseId.Trim() }

if ($databaseId) {
    $state = docker inspect --format '{{.State.Status}}|{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' $databaseId
    if ($LASTEXITCODE -ne 0) {
        throw 'Docker could not inspect the database container. Restart Docker Desktop and retry.'
    }
} else {
    $state = 'missing|none'
}

if (-not ($state -eq 'running|healthy' -or $state -eq 'running|none')) {
    docker compose up -d db
    if ($LASTEXITCODE -ne 0) {
        throw 'Docker could not start the database container. Check Docker Desktop and the database image.'
    }
    $databaseId = docker compose ps -q db | Select-Object -First 1
    if ($databaseId) { $databaseId = $databaseId.Trim() }
    if (-not $databaseId) {
        throw 'The database container was not created. Check docker compose ps -a and the database logs.'
    }
}

$ready = $false
for ($attempt = 0; $attempt -lt 60; $attempt++) {
    $state = docker inspect --format '{{.State.Status}}|{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' $databaseId
    if ($LASTEXITCODE -ne 0) {
        throw 'Docker could not inspect the database container. Restart Docker Desktop and retry.'
    }
    if ($state -eq 'running|healthy' -or $state -eq 'running|none') {
        $ready = $true
        break
    }
    if ($state.StartsWith('exited|') -or $state.StartsWith('dead|')) {
        docker compose logs --tail=60 db
        throw 'The database container stopped before becoming ready. Review its logs above.'
    }
    Start-Sleep -Seconds 2
}
if (-not $ready) {
    docker compose logs --tail=60 db
    throw 'The database did not become healthy within two minutes. Review its logs above.'
}

$migrationPath = Join-Path $PSScriptRoot 'migrations/20261230_project_messages.sql'
$migrationSql = Get-Content -LiteralPath $migrationPath -Raw -Encoding UTF8
$migrationBase64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($migrationSql))
$containerCommand = "printf '%s' '$migrationBase64' | base64 -d | mysql -uroot -p`"`$MYSQL_ROOT_PASSWORD`" graduationproject"

docker compose exec -T db sh -c $containerCommand
if ($LASTEXITCODE -ne 0) {
    throw 'The VeraQA database migration failed. Check that Docker Desktop and the db service are running.'
}

Write-Host 'Project messages and presence tables are ready.'
