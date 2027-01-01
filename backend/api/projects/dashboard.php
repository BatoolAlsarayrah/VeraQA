<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/workspace-helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "workspace");

    $userId = $_SESSION["user_id"];
    $capabilities = $member["capabilities"];

    // Project target date.
    $projects = workspace_rows(
        $pdo,
        "SELECT target_date
         FROM projects
         WHERE id = ?",
        [$projectId]
    );

    $targetDate = $projects[0]["target_date"];

    // SRS files.
    $srsFiles = workspace_count(
        $pdo,
        "SELECT COUNT(*)
         FROM srs_documents
         WHERE project_id = ?",
        [$projectId]
    );

    // Review statistics.
    $requirements = workspace_review_counts(
        $pdo,
        $projectId,
        "specifications"
    );

    $scenarios = workspace_review_counts(
        $pdo,
        $projectId,
        "scenarios"
    );

    $testCases = workspace_review_counts(
        $pdo,
        $projectId,
        "test_cases"
    );

    // Current run.
    $currentRun = workspace_current_run(
        $pdo,
        $projectId
    );

    $stageRun = null;
    $run = null;
    $runReference = null;

    if ($currentRun !== null) {
        $runReference = workspace_run(
            $currentRun["run_number"],
            $currentRun["name"]
        );

        $stageRun = array_merge(
            $runReference,
            [
                "total" => (int) $currentRun["total"],
                "ran" => (int) $currentRun["total"]
                    - (int) $currentRun["not_run"]
            ]
        );

        $run = array_merge(
            $runReference,
            [
                "counts" => [
                    "passed" => (int) $currentRun["passed"],
                    "failed" => (int) $currentRun["failed"],
                    "blocked" => (int) $currentRun["blocked"],
                    "notRun" => (int) $currentRun["not_run"]
                ]
            ]
        );
    }

    // Open defects by severity.
    $severityCounts = [
        "critical" => 0,
        "high" => 0,
        "medium" => 0,
        "low" => 0
    ];

    $rows = workspace_rows(
        $pdo,
        "SELECT severity, COUNT(*) AS total
         FROM defects
         WHERE project_id = ?
           AND status NOT IN ('closed', 'invalid')
         GROUP BY severity",
        [$projectId]
    );

    foreach ($rows as $row) {
        $severityCounts[$row["severity"]] =
            (int) $row["total"];
    }

    // Build the attention list.
    $attention = [];

    // 1. Items awaiting approval.
    if (in_array("approve", $capabilities, true)) {
        $reviewRequirements = $requirements;
        $reviewScenarios = $scenarios;
        $reviewTestCases = $testCases;
        if (!in_array("manage", $capabilities, true)) {
            $reviewRequirements = workspace_review_counts($pdo, $projectId, "specifications", $userId);
            $reviewScenarios = workspace_review_counts($pdo, $projectId, "scenarios", $userId);
            $reviewTestCases = workspace_review_counts($pdo, $projectId, "test_cases", $userId);
        }
        $reviewItems = [
            "review-requirements" => $reviewRequirements["pending"],
            "approve-scenarios" => $reviewScenarios["pending"],
            "approve-test-cases" => $reviewTestCases["pending"]
        ];

        foreach ($reviewItems as $kind => $count) {
            if ($count > 0) {
                $attention[] = workspace_attention(
                    $kind,
                    $count
                );
            }
        }
    }

    // 2. The person's own tests not yet run.
    $notRun = workspace_count(
        $pdo,
        "SELECT COUNT(*)
         FROM test_run_entries e
         JOIN test_runs r ON r.id = e.run_id
         WHERE r.project_id = ?
           AND r.status = 'active'
           AND e.assignee_id = ?
           AND e.result = 'not-run'",
        [$projectId, $userId]
    );

    if ($notRun > 0) {
        $attention[] = workspace_attention(
            "run-tests",
            $notRun
        );
    }

    // 3. Failed and blocked tests in the current run.
    if ($currentRun !== null) {
        $rows = workspace_rows(
            $pdo,
            "SELECT
                e.result,
                tc.public_id,
                tc.title,
                d.public_id AS defect_id,
                d.title AS defect_title,
                d.status AS defect_status
             FROM test_run_entries e
             JOIN test_cases tc
                ON tc.id = e.test_case_id
                AND tc.project_id = ?
             LEFT JOIN defects d
                ON d.id = CASE
                    WHEN e.result = 'blocked'
                    THEN e.blocked_defect_id
                    ELSE (
                        SELECT d2.id
                        FROM defects d2
                        WHERE d2.project_id = tc.project_id
                          AND d2.source_run_id = e.run_id
                          AND d2.source_test_case_id = tc.id
                        ORDER BY d2.reported_at DESC, d2.id DESC
                        LIMIT 1
                    )
                END
                AND d.project_id = tc.project_id
             WHERE e.run_id = ?
               AND e.result IN ('failed', 'blocked')
             ORDER BY
                CASE e.result
                    WHEN 'failed' THEN 0
                    ELSE 1
                END,
                tc.public_id",
            [$projectId, $currentRun["id"]]
        );

        foreach ($rows as $row) {
            $attention[] = workspace_attention(
                $row["result"] === "failed"
                    ? "failed-test"
                    : "blocked-test",
                null,
                workspace_item(
                    "test-case",
                    $row["public_id"],
                    $row["title"]
                ),
                $runReference,
                workspace_defect(
                    $row["defect_id"],
                    $row["defect_title"],
                    $row["defect_status"]
                )
            );
        }
    }

    // 4. Fixed defects awaiting retest.
    $rows = workspace_rows(
        $pdo,
        "SELECT
            d.public_id,
            d.title,
            d.status,
            tc.public_id AS test_case_id,
            tc.title AS test_case_title
         FROM defects d
         LEFT JOIN test_cases tc
            ON tc.id = d.source_test_case_id
            AND tc.project_id = d.project_id
         WHERE d.project_id = ?
           AND d.status = 'fixed'
         ORDER BY d.public_id",
        [$projectId]
    );

    foreach ($rows as $row) {
        $attention[] = workspace_attention(
            "retest",
            null,
            workspace_item(
                "test-case",
                $row["test_case_id"],
                $row["test_case_title"]
            ),
            null,
            workspace_defect(
                $row["public_id"],
                $row["title"],
                $row["status"]
            )
        );
    }

    // Final dashboard response.
    json_response([
        "targetDate" => $targetDate,
        "stages" => [
            "srs" => [
                "files" => $srsFiles
            ],
            "requirements" => $requirements,
            "scenarios" => $scenarios,
            "testCases" => $testCases,
            "run" => $stageRun,
            "defects" => [
                "open" => array_sum($severityCounts),
                "critical" => $severityCounts["critical"]
            ]
        ],
        "attention" => $attention,
        "run" => $run,
        "defects" => $severityCounts,
        "activity" => workspace_activity(
            $pdo,
            $projectId
        )
    ]);

} catch (Throwable $e) {
    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to retrieve the dashboard.",
        500
    );
}
