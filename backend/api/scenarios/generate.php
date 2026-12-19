<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/../n8n-integration.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "approve");

    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Lock the project to prevent duplicate generation jobs.

    $stmt = $pdo->prepare("
        SELECT id
        FROM projects
        WHERE id = ?
        FOR UPDATE
    ");

    $stmt->execute([$projectId]);

    // Check for an existing active scenario generation job.

    $stmt = $pdo->prepare("
        SELECT id
        FROM jobs
        WHERE project_id = ?
        AND kind = 'scenario-generation'
        AND status IN ('queued', 'running')
        LIMIT 1
    ");

    $stmt->execute([$projectId]);

    if ($stmt->fetch()) {
        $pdo->rollBack();

        api_error(
            "conflict",
            "Scenario generation is already running in this project.",
            409
        );
    }

    // Find approved requirements without scenarios.

    $stmt = $pdo->prepare("
        SELECT r.id, r.public_id, r.title,
               COALESCE(NULLIF(r.original_text, ''), r.description) AS requirement_text,
               r.type AS requirement_type
        FROM specifications r
        WHERE r.project_id = ?
        AND r.status = 'approved'
        AND NOT EXISTS (
            SELECT 1
            FROM scenarios s
            WHERE s.project_id = r.project_id
            AND s.requirement_id = r.id
        )
        ORDER BY r.public_id ASC
    ");

    $stmt->execute([$projectId]);

    $requirements = $stmt->fetchAll();

    if (!$requirements) {
        $pdo->rollBack();

        api_error(
            "conflict",
            "There are no approved requirements without scenarios.",
            409
        );
    }

    // Prepare generation items.

    $items = [];

    foreach ($requirements as $requirement) {

        $items[] = [
            "id" => $requirement["public_id"],
            "title" => $requirement["title"],
            "progress" => "waiting",
            "drafted" => 0
        ];
    }

    // Prepare generation steps.

    $labels = [
        "Reading approved requirements",
        "Drafting test scenarios",
        "Checking scenario coverage",
        "Saving scenario drafts"
    ];

    $steps = [];

    foreach ($labels as $label) {

        $steps[] = [
            "label" => $label,
            "status" => "waiting",
            "detail" => null
        ];
    }

    $jobId = "job-" . bin2hex(random_bytes(16));

    // Create the queued generation job.

    $stmt = $pdo->prepare("
        INSERT INTO jobs (
            public_id,
            project_id,
            started_by,
            kind,
            status,
            current_step,
            steps,
            progress,
            files,
            started_at
        )
        VALUES (
            ?, ?, ?,
            'scenario-generation',
            'queued',
            0, ?, 0, ?, NOW()
        )
    ");

    $stmt->execute([
        $jobId,
        $projectId,
        $userId,
        json_encode($steps, JSON_THROW_ON_ERROR),
        json_encode($items, JSON_THROW_ON_ERROR)
    ]);

    $pdo->commit();

    // Dispatch only after the job is committed so progress callbacks can resolve it.
    n8n_dispatch_scenario_generation($pdo, $jobId, $projectId, $requirements);

    json_response(["jobId" => $jobId], 202);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Scenario generation error: " . $e->getMessage());
api_error("server_error", "An unexpected error occurred.", 500);}
