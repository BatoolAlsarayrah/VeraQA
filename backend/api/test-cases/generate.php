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
    require_capability($member, "ai");
    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Serialize generation starts within the project.
    $stmt = $pdo->prepare("SELECT id FROM projects WHERE id = ? FOR UPDATE");
    $stmt->execute([$projectId]);

    $stmt = $pdo->prepare("SELECT id
        FROM jobs
        WHERE project_id = ?
          AND kind = 'test-case-generation'
          AND status IN ('queued', 'running')
        LIMIT 1");
    $stmt->execute([$projectId]);
    if ($stmt->fetch()) {
        $pdo->rollBack();
        api_error("conflict", "Test case generation is already running in this project.", 409);
    }

    // Build the workflow input only from approved scenarios in this project.
    $stmt = $pdo->prepare("SELECT
            s.id AS scenario_internal_id,
            s.public_id AS scenario_public_id,
            s.title AS scenario_title,
            s.description AS scenario_description,
            s.precondition AS scenario_precondition,
            s.type AS scenario_type,
            s.test_data AS scenario_test_data,
            r.public_id AS requirement_public_id,
            r.title AS requirement_title,
            r.priority AS requirement_priority,
            COALESCE(NULLIF(r.original_text, ''), r.description) AS requirement_text
        FROM scenarios s
        JOIN specifications r
          ON r.id = s.requirement_id
         AND r.project_id = s.project_id
        WHERE s.project_id = ?
          AND s.status = 'approved'
          AND NOT EXISTS (
              SELECT 1 FROM test_cases tc
              WHERE tc.project_id = s.project_id
                AND tc.scenario_id = s.id
          )
        ORDER BY CASE r.priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 WHEN 'low' THEN 4 ELSE 5 END, s.public_id ASC
        FOR UPDATE");
    $stmt->execute([$projectId]);
    $scenarios = $stmt->fetchAll();

    if (!$scenarios) {
        $pdo->rollBack();
        api_error("conflict", "There are no approved scenarios without test cases.", 409);
    }

    $items = [];
    foreach ($scenarios as $scenario) {
        $items[] = [
            "id" => $scenario["scenario_public_id"],
            "title" => $scenario["scenario_title"],
            "progress" => "waiting",
            "drafted" => 0,
        ];
    }

    $steps = [];
    foreach ([
        "Reading approved scenarios",
        "Drafting test cases",
        "Checking test case coverage",
        "Saving test case drafts",
    ] as $label) {
        $steps[] = ["label" => $label, "status" => "waiting", "detail" => null];
    }

    $jobId = "job-" . bin2hex(random_bytes(16));
    $stmt = $pdo->prepare("INSERT INTO jobs (
            public_id, project_id, started_by, kind, status, current_step,
            steps, progress, files, started_at
        ) VALUES (?, ?, ?, 'test-case-generation', 'queued', 0, ?, 0, ?, NOW())");
    $stmt->execute([
        $jobId,
        $projectId,
        $userId,
        json_encode($steps, JSON_THROW_ON_ERROR),
        json_encode($items, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
    ]);

    $pdo->commit();

    // The job must be committed before n8n can send its first callback.
    n8n_dispatch_test_case_generation($pdo, $jobId, $projectId, $scenarios);

    json_response(["jobId" => $jobId], 202);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Test case generation error: " . $e->getMessage());
    api_error("server_error", "An unexpected error occurred.", 500);
}
