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
            e.recorded_at,
            e.environment AS entry_environment,
            runner.first_name AS runner_first_name,
            runner.last_name AS runner_last_name,
            d.public_id AS blocked_defect_id,
            d.title AS blocked_defect_title,
            d.status AS blocked_defect_status,
            r.run_number,
            r.name AS run_name,
            r.environment AS run_environment
         FROM test_run_entries e
         JOIN test_runs r
            ON r.id = e.run_id
         LEFT JOIN users runner
            ON runner.id = e.recorded_by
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

    if ($row["result"] === "failed") {
        $steps = json_decode($row["step_results"] ?? "[]", true) ?? [];
        foreach ($steps as $entry) {
            if (($entry["result"] ?? null) === "failed") {
                $step = isset($entry["n"]) ? (int) $entry["n"] : null;
                break;
            }
        }
    }

    if ($row["result"] === "blocked") {
        $step = $row["blocked_step"] === null ? null : (int) $row["blocked_step"];
    }

    $lastRun = null;
    if ($row["result"] !== "not-run") {
        $runner = null;
        if ($row["runner_first_name"] !== null) {
            $runner = trim(
                $row["runner_first_name"] . " " .
                $row["runner_last_name"]
            );
        }
        $lastRun = [
            "number" => (int) $row["run_number"],
            "name" => $row["run_name"],
            "step" => $step,
            "at" => $row["recorded_at"],
            "by" => $runner,
            "environment" => $row["entry_environment"] ?: $row["run_environment"]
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

function traceability_test_defects($pdo, $projectId, $testCaseId)
{
    $rows = workspace_rows(
        $pdo,
        "SELECT
            d.public_id,
            d.title,
            d.status,
            d.severity,
            d.priority,
            d.assignee_id,
            u.first_name AS assignee_first_name,
            u.last_name AS assignee_last_name
         FROM defects d
         LEFT JOIN users u ON u.id = d.assignee_id
         WHERE d.project_id = ?
           AND d.source_test_case_id = ?
         ORDER BY d.public_id ASC",
        [$projectId, $testCaseId]
    );

    $defects = [];
    foreach ($rows as $row) {
        $assignee = null;
        if ($row["assignee_id"] !== null) {
            $assignee = [
                "id" => (string) $row["assignee_id"],
                "name" => trim(
                    $row["assignee_first_name"] . " " .
                    $row["assignee_last_name"]
                )
            ];
        }
        $defects[] = [
            "id" => (string) $row["public_id"],
            "title" => $row["title"],
            "status" => $row["status"],
            "severity" => $row["severity"],
            "priority" => $row["priority"],
            "assignee" => $assignee
        ];
    }
    return $defects;
}
