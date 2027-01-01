<?php

require_once __DIR__ . "/traceability-helpers.php";
require_once __DIR__ . "/workload-helpers.php";

// Build coverage for every approved requirement.
function reports_coverage($pdo, $projectId)
{
    $requirements = workspace_rows(
        $pdo,
        "SELECT id, public_id, title
         FROM specifications
         WHERE project_id = ?
           AND status = 'approved'
         ORDER BY public_id",
        [$projectId]
    );

    $coverage = [];

    foreach ($requirements as $requirement) {

        $scenarioCount = workspace_count(
            $pdo,
            "SELECT COUNT(*)
             FROM scenarios
             WHERE project_id = ?
               AND requirement_id = ?
               AND status = 'approved'",
            [$projectId, $requirement["id"]]
        );

        $tests = workspace_rows(
            $pdo,
            "SELECT tc.id
             FROM test_cases tc
             JOIN scenarios s
                ON s.id = tc.scenario_id
                AND s.project_id = tc.project_id
             WHERE tc.project_id = ?
               AND s.requirement_id = ?
               AND tc.status = 'approved'",
            [$projectId, $requirement["id"]]
        );

        $passed = 0;
        $openDefects = 0;

        foreach ($tests as $test) {

            $execution = traceability_last_execution(
                $pdo,
                $projectId,
                $test["id"]
            );

            if ($execution["lastResult"] === "passed") {
                $passed++;
            }

            $openDefects += workspace_count(
                $pdo,
                "SELECT COUNT(*)
                 FROM defects
                 WHERE project_id = ?
                   AND source_test_case_id = ?
                   AND status NOT IN ('closed', 'invalid')",
                [$projectId, $test["id"]]
            );
        }

        $coverage[] = [
            "requirement" => [
                "id" => $requirement["public_id"],
                "title" => $requirement["title"] ?? ""
            ],
            "scenarios" => $scenarioCount,
            "testCases" => count($tests),
            "passed" => $passed,
            "openDefects" => $openDefects
        ];
    }

    return $coverage;
}

// Retrieve test run statistics for the selected period.
function reports_runs($pdo, $projectId, $period)
{
    $filter = match ($period) {
        "active" => "AND r.status = 'active'",
        "30d" => "AND r.started_at >= NOW() - INTERVAL 30 DAY",
        "all" => "",
        default => throw new InvalidArgumentException(
            "Invalid period."
        )
    };

    $rows = workspace_rows(
        $pdo,
        "SELECT
            r.run_number,
            SUM(e.result = 'passed') AS passed,
            SUM(e.result = 'failed') AS failed,
            SUM(e.result = 'blocked') AS blocked,
            SUM(e.result = 'not-run') AS not_run
         FROM test_runs r
         LEFT JOIN test_run_entries e
            ON e.run_id = r.id
         WHERE r.project_id = ?
         $filter
         GROUP BY r.id, r.run_number
         ORDER BY r.run_number ASC",
        [$projectId]
    );

    $runs = [];

    foreach ($rows as $row) {
        $runs[] = [
            "number" => (int) $row["run_number"],
            "passed" => (int) $row["passed"],
            "failed" => (int) $row["failed"],
            "blocked" => (int) $row["blocked"],
            "notRun" => (int) $row["not_run"]
        ];
    }

    return $runs;
}

// Calculate the current run's pass rate.
function reports_pass_rate($pdo, $projectId)
{
    $run = workspace_current_run(
        $pdo,
        $projectId
    );

    if ($run === null) {
        return [
            "run" => null,
            "passed" => 0,
            "ran" => 0,
            "blocked" => 0,
            "notRun" => 0,
            "total" => 0
        ];
    }

    return [
        "run" => (int) $run["run_number"],
        "passed" => (int) $run["passed"],
        "ran" =>
            (int) $run["passed"] +
            (int) $run["failed"],
        "blocked" => (int) $run["blocked"],
        "notRun" => (int) $run["not_run"],
        "total" => (int) $run["total"]
    ];
}

function reports_defect_statuses($pdo, $projectId)
{
    $counts = [
        "open" => 0,
        "inProgress" => 0,
        "readyForRetest" => 0,
        "closed" => 0,
        "invalid" => 0
    ];
    $rows = workspace_rows(
        $pdo,
        "SELECT status, COUNT(*) AS total
         FROM defects
         WHERE project_id = ?
         GROUP BY status",
        [$projectId]
    );
    foreach ($rows as $row) {
        $status = $row["status"];
        $key = match ($status) {
            "open", "reopened" => "open",
            "in-progress" => "inProgress",
            "fixed", "retest" => "readyForRetest",
            "closed" => "closed",
            "invalid" => "invalid",
            default => null
        };
        if ($key !== null) {
            $counts[$key] += (int) $row["total"];
        }
    }
    return $counts;
}

function reports_top_open_defects($pdo, $projectId)
{
    $rows = workspace_rows(
        $pdo,
        "SELECT public_id, title, severity, status
         FROM defects
         WHERE project_id = ?
           AND status NOT IN ('closed', 'invalid')
         ORDER BY
            CASE severity
                WHEN 'critical' THEN 1
                WHEN 'high' THEN 2
                WHEN 'medium' THEN 3
                ELSE 4
            END ASC,
            updated_at DESC,
            public_id DESC
         LIMIT 5",
        [$projectId]
    );
    return array_map(
        static fn($row) => [
            "id" => (string) $row["public_id"],
            "title" => $row["title"],
            "severity" => $row["severity"],
            "status" => $row["status"]
        ],
        $rows
    );
}

// Count unresolved defects by severity.
function reports_open_defects($pdo, $projectId)
{
    $counts = [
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
        $counts[$row["severity"]] = (int) $row["total"];
    }

    return $counts;
}

// Group defects into the three lifecycle columns used in the test summary report.
function reports_defect_breakdown($pdo, $projectId)
{
    $counts = [];
    foreach (["critical", "high", "medium", "low"] as $severity) {
        $counts[$severity] = [
            "open" => 0,
            "retest" => 0,
            "closed" => 0,
            "total" => 0
        ];
    }

    $rows = workspace_rows(
        $pdo,
        "SELECT severity, status, COUNT(*) AS total
         FROM defects
         WHERE project_id = ?
           AND status <> 'invalid'
         GROUP BY severity, status",
        [$projectId]
    );

    foreach ($rows as $row) {
        $column = match ($row["status"]) {
            "open", "reopened", "in-progress" => "open",
            "fixed", "retest" => "retest",
            "closed" => "closed",
            default => null
        };
        if ($column === null || !isset($counts[$row["severity"]])) {
            continue;
        }
        $amount = (int) $row["total"];
        $counts[$row["severity"]][$column] += $amount;
        $counts[$row["severity"]]["total"] += $amount;
    }

    return $counts;
}

// Calculate AI draft review outcomes.
function reports_ai($pdo, $projectId)
{
    $counts = [
        "accepted" => 0,
        "edited" => 0,
        "rejected" => 0
    ];

    $tables = [
        "specifications" => "requirement",
        "scenarios" => "scenario",
        "test_cases" => "test-case"
    ];

    foreach ($tables as $table => $type) {

        $rows = workspace_rows(
            $pdo,
            "SELECT
                d.status,
                EXISTS (
                    SELECT 1
                    FROM item_history h
                    WHERE h.project_id = d.project_id
                      AND h.item_type = ?
                      AND h.item_id = d.id
                      AND h.action IN (
                          'edited',
                          'rewrite-accepted'
                      )
                      AND h.id < (
                          SELECT MAX(a.id)
                          FROM item_history a
                          WHERE a.project_id = d.project_id
                            AND a.item_type = h.item_type
                            AND a.item_id = d.id
                            AND a.action = 'approved'
                      )
                ) AS was_edited
             FROM $table d
             WHERE d.project_id = ?
               AND d.origin = 'ai'
               AND d.status IN (
                   'approved',
                   'rejected',
                   'declined'
               )",
            [$type, $projectId]
        );

        foreach ($rows as $row) {

            if (in_array(
                $row["status"],
                ["rejected", "declined"],
                true
            )) {
                $counts["rejected"]++;

            } elseif ((int) $row["was_edited"] === 1) {
                $counts["edited"]++;

            } else {
                $counts["accepted"]++;
            }
        }
    }

    return $counts;
}

// Calculate workload for active project members.
function reports_workload($pdo, $projectId)
{
    $rows = workspace_rows(
        $pdo,
        "SELECT
            u.id,
            u.first_name,
            u.last_name,
            r.name AS role_name
         FROM project_members pm
         JOIN users u ON u.id = pm.user_id
         JOIN roles r ON r.id = pm.role_id
         WHERE pm.project_id = ?
         ORDER BY u.id",
        [$projectId]
    );

    $workload = [];

    foreach ($rows as $row) {

        $role = str_replace(
            " ",
            "-",
            strtolower($row["role_name"])
        );

        $counts = project_member_workload(
            $pdo,
            $projectId,
            $row["id"],
            $role
        );

        $workload[] = [
            "person" => [
                "id" => (string) $row["id"],
                "name" => $row["first_name"] .
                    " " . $row["last_name"]
            ],
            "role" => $role,
            "done" => $counts["done"],
            "total" => $counts["assigned"]
        ];
    }

    return $workload;
}
