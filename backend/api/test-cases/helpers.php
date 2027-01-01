<?php

function test_case_current_run($pdo, $projectId)
{
    // Find the active run with the most test cases.
    // Prefer the newest run when counts are equal.

    $stmt = $pdo->prepare("
        SELECT r.id
        FROM test_runs r
        LEFT JOIN test_run_entries e
            ON e.run_id = r.id
        WHERE r.project_id = ?
        AND r.status = 'active'
        GROUP BY r.id, r.started_at
        ORDER BY COUNT(e.id) DESC,
                 r.started_at DESC,
                 r.id DESC
        LIMIT 1
    ");

    $stmt->execute([$projectId]);

    $run = $stmt->fetch();

    return $run ? $run["id"] : null;
}


function test_case_summary_sql()
{
    return "
        SELECT
            tc.*,

            s.public_id AS scenario_public_id,
            s.title AS scenario_title,

            r.public_id AS requirement_public_id,
            r.title AS requirement_title,

            COALESCE(
                (
                    SELECT e.result
                    FROM test_run_entries e
                    JOIN test_runs tr
                        ON tr.id = e.run_id
                    WHERE e.test_case_id = tc.id
                    AND tr.project_id = tc.project_id
                    AND e.result <> 'not-run'
                    ORDER BY e.recorded_at DESC,
                             e.id DESC
                    LIMIT 1
                ),
                'not-run'
            ) AS last_result,

            u.id AS assignee_user_id,
            u.first_name AS assignee_first_name,
            u.last_name AS assignee_last_name

        FROM test_cases tc

        JOIN scenarios s
            ON s.id = tc.scenario_id
            AND s.project_id = tc.project_id

        JOIN specifications r
            ON r.id = s.requirement_id
            AND r.project_id = tc.project_id

        LEFT JOIN test_run_entries current_entry
            ON current_entry.test_case_id = tc.id
            AND current_entry.run_id = ?

        LEFT JOIN users u
            ON u.id = COALESCE(tc.assignee_id, current_entry.assignee_id)
    ";
}


function test_case_summary($row)
{
    $assignee = null;

    if ($row["assignee_user_id"] !== null) {

        $assignee = [
            "id" => (string) $row["assignee_user_id"],
            "name" => trim(
                $row["assignee_first_name"] . " " .
                $row["assignee_last_name"]
            )
        ];
    }

    return [
        "id" => $row["public_id"],
        "title" => $row["title"],
        "type" => $row["type"],
        "priority" => $row["priority"],
        "status" => $row["status"],
        "origin" => $row["origin"],
        "lastResult" => $row["last_result"],

        "scenario" => [
            "id" => $row["scenario_public_id"],
            "title" => $row["scenario_title"]
        ],

        "assignee" => $assignee
    ];
}


function test_case_utc_date($value)
{
    if ($value === null) {
        return null;
    }

    $date = new DateTime(
        $value,
        new DateTimeZone("Asia/Amman")
    );

    $date->setTimezone(new DateTimeZone("UTC"));

    return $date->format("Y-m-d\TH:i:s.v\Z");
}
function test_case_failed_step($row)
{
    if ($row["result"] === "blocked") {
        return $row["blocked_step"] !== null
            ? (int) $row["blocked_step"]
            : null;
    }

    if ($row["result"] === "failed") {

        $steps = json_decode(
            $row["step_results"] ?? "[]",
            true
        ) ?? [];

        foreach ($steps as $step) {

            if (($step["result"] ?? null) === "failed") {
                return (int) $step["n"];
            }
        }
    }

    return null;
}


function test_case_runs($pdo, $projectId, $testCaseId)
{
    $stmt = $pdo->prepare("
        SELECT
            r.run_number,
            r.name,
            e.result,
            e.step_results,
            e.blocked_step,
            e.recorded_at,
            u.id AS user_id,
            u.first_name,
            u.last_name
        FROM test_run_entries e
        JOIN test_runs r
            ON r.id = e.run_id
        LEFT JOIN users u
            ON u.id = e.recorded_by
        WHERE r.project_id = ?
        AND e.test_case_id = ?
        ORDER BY r.started_at DESC, r.id DESC
    ");

    $stmt->execute([
        $projectId,
        $testCaseId
    ]);

    $runs = [];

    foreach ($stmt->fetchAll() as $row) {

        $ranBy = null;

        if (
            $row["user_id"] !== null &&
            $row["result"] !== "not-run"
        ) {
            $ranBy = [
                "id" => (string) $row["user_id"],
                "name" => trim(
                    $row["first_name"] . " " .
                    $row["last_name"]
                )
            ];
        }

        $runs[] = [
            "number" => (int) $row["run_number"],
            "name" => $row["name"],
            "result" => $row["result"],
            "failedStep" => test_case_failed_step($row),
            "at" => test_case_utc_date($row["recorded_at"]),
            "ranBy" => $ranBy
        ];
    }

    return $runs;
}


function test_case_defects($pdo, $projectId, $testCaseId)
{
    $stmt = $pdo->prepare("
        SELECT public_id, title, status
        FROM defects
        WHERE project_id = ?
        AND source_test_case_id = ?
        ORDER BY public_id ASC
    ");

    $stmt->execute([
        $projectId,
        $testCaseId
    ]);

    $defects = [];

    foreach ($stmt->fetchAll() as $row) {

        $defects[] = [
            "id" => $row["public_id"],
            "title" => $row["title"],
            "status" => $row["status"]
        ];
    }

    return $defects;
}


function test_case_history($pdo, $projectId, $testCaseId)
{
    $stmt = $pdo->prepare("
        SELECT
            h.*,
            u.first_name,
            u.last_name
        FROM item_history h
        LEFT JOIN users u
            ON u.id = h.actor_id
            AND h.actor_type = 'person'
        WHERE h.project_id = ?
        AND h.item_type = 'test-case'
        AND h.item_id = ?
        ORDER BY h.created_at ASC, h.id ASC
    ");

    $stmt->execute([
        $projectId,
        $testCaseId
    ]);

    $history = [];

    foreach ($stmt->fetchAll() as $row) {

        if ($row["actor_type"] === "ai") {

            $actor = [
                "type" => "ai"
            ];

        } else {

            $actor = [
                "type" => "person",
                "id" => (string) $row["actor_id"],
                "name" => trim(
                    $row["first_name"] . " " .
                    $row["last_name"]
                )
            ];
        }

        $history[] = [
            "at" => test_case_utc_date($row["created_at"]),
            "actor" => $actor,
            "action" => $row["action"],
            "note" => $row["note"]
        ];
    }

    return $history;
}
