<?php

require_once __DIR__ . "/workspace-helpers.php";
require_once __DIR__ . "/work-history.php";

function project_member_workload(
    $pdo,
    $projectId,
    $userId,
    $role
) {
    project_work_history_ensure($pdo);
    $assigned = 0;
    $done = 0;

    if ($role === "developer") {

        $rows = workspace_rows(
            $pdo,
            "SELECT
                COUNT(*) AS assigned,
                SUM(status IN ('fixed', 'closed')) AS done
             FROM defects
             WHERE project_id = ?
               AND assignee_id = ?",
            [$projectId, $userId]
        );

        return [
            "assigned" => (int) $rows[0]["assigned"],
            "done" => (int) $rows[0]["done"],
            "unit" => "defects",
            "timeliness" => project_work_history_summary($pdo, $projectId, $userId)
        ];
    }

    // Count assigned requirements, scenarios and test cases.
    $tables = [
        "specifications",
        "scenarios",
        "test_cases"
    ];

    foreach ($tables as $table) {

        $rows = workspace_rows(
            $pdo,
            "SELECT
                COUNT(*) AS assigned,
                SUM(status IN (
                    'approved',
                    'rejected',
                    'declined'
                )) AS done
             FROM $table
             WHERE project_id = ?
               AND assignee_id = ?",
            [$projectId, $userId]
        );

        $assigned += (int) $rows[0]["assigned"];
        $done += (int) $rows[0]["done"];
    }

    // Count assigned tests in active runs.
    $rows = workspace_rows(
        $pdo,
        "SELECT
            COUNT(*) AS assigned,
            SUM(e.result != 'not-run') AS done
         FROM test_run_entries e
         JOIN test_runs r ON r.id = e.run_id
         WHERE r.project_id = ?
           AND r.status = 'active'
           AND e.assignee_id = ?",
        [$projectId, $userId]
    );

    $assigned += (int) $rows[0]["assigned"];
    $done += (int) $rows[0]["done"];

    return [
        "assigned" => $assigned,
        "done" => $done,
        "unit" => "items",
        "timeliness" => project_work_history_summary($pdo, $projectId, $userId)
    ];
}
