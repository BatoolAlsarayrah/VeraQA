<?php

require_once __DIR__ . "/workspace-helpers.php";

function traceability_last_execution($pdo, $projectId, $testCaseId)
{
    $rows = workspace_rows(
        $pdo,
        "SELECT
            e.result,
            e.step_results,
            e.blocked_step,
            d.public_id AS blocked_defect_id,
            d.title AS blocked_defect_title,
            d.status AS blocked_defect_status,
            r.run_number,
            r.name AS run_name
         FROM test_run_entries e
         JOIN test_runs r
            ON r.id = e.run_id
         LEFT JOIN defects d
            ON d.id = e.blocked_defect_id
            AND d.project_id = r.project_id
         WHERE r.project_id = ?
           AND e.test_case_id = ?
           AND e.recorded_at IS NOT NULL
         ORDER BY e.recorded_at DESC, e.id DESC
         LIMIT 1",
        [$projectId, $testCaseId]
    );

    if (empty($rows)) {
        return [
            "lastResult" => "not-run",
            "lastRun" => null,
            "blockedBy" => null
        ];
    }

    $row = $rows[0];

    $step = null;

    // Identify the step that caused the failure.
    if ($row["result"] === "failed") {
        $steps = json_decode(
            $row["step_results"] ?? "[]",
            true
        ) ?? [];

        foreach ($steps as $entry) {
            if (($entry["result"] ?? null) === "failed") {
                $step = isset($entry["n"])
                    ? (int) $entry["n"]
                    : null;

                break;
            }
        }
    }

    // Identify the step that blocked the test.
    if ($row["result"] === "blocked") {
        $step = $row["blocked_step"] === null
            ? null
            : (int) $row["blocked_step"];
    }

    $lastRun = null;

    if ($row["result"] !== "not-run") {
        $lastRun = [
            "number" => (int) $row["run_number"],
            "name" => $row["run_name"],
            "step" => $step
        ];
    }

    $blockedBy = null;

    if ($row["result"] === "blocked") {
        $blockedBy = workspace_defect(
            $row["blocked_defect_id"],
            $row["blocked_defect_title"],
            $row["blocked_defect_status"]
        );
    }

    return [
        "lastResult" => $row["result"],
        "lastRun" => $lastRun,
        "blockedBy" => $blockedBy
    ];
}

function traceability_test_defects(
    $pdo,
    $projectId,
    $testCaseId
) {
    $rows = workspace_rows(
        $pdo,
        "SELECT public_id, title, status
         FROM defects
         WHERE project_id = ?
           AND source_test_case_id = ?
         ORDER BY public_id ASC",
        [$projectId, $testCaseId]
    );

    $defects = [];

    foreach ($rows as $row) {
        $defects[] = workspace_defect(
            $row["public_id"],
            $row["title"],
            $row["status"]
        );
    }

    return $defects;
}