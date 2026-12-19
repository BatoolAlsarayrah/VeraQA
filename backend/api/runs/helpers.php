<?php

require_once __DIR__ . "/../bootstrap.php";

function run_utc_date($value)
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

function run_summary_sql()
{
    return "
        SELECT
            r.*,

            (
                SELECT COUNT(*)
                FROM test_run_entries e
                WHERE e.run_id = r.id
                AND e.result = 'passed'
            ) AS passed_count,

            (
                SELECT COUNT(*)
                FROM test_run_entries e
                WHERE e.run_id = r.id
                AND e.result = 'failed'
            ) AS failed_count,

            (
                SELECT COUNT(*)
                FROM test_run_entries e
                WHERE e.run_id = r.id
                AND e.result = 'blocked'
            ) AS blocked_count,

            (
                SELECT COUNT(*)
                FROM test_run_entries e
                WHERE e.run_id = r.id
                AND e.result = 'not-run'
            ) AS not_run_count

        FROM test_runs r
    ";
}

function run_summary($row)
{
    return [
        "number" => (int) $row["run_number"],
        "name" => $row["name"],
        "environment" => $row["environment"],
        "status" => $row["status"],
        "startedAt" => run_utc_date($row["started_at"]),
        "closedAt" => run_utc_date($row["closed_at"]),

        "counts" => [
            "passed" => (int) $row["passed_count"],
            "failed" => (int) $row["failed_count"],
            "blocked" => (int) $row["blocked_count"],
            "notRun" => (int) $row["not_run_count"]
        ]
    ];
}

function run_entries($pdo, $projectId, $runId)
{
    $stmt = $pdo->prepare("
        SELECT
            e.*,

            tc.public_id AS test_case_public_id,
            tc.title AS test_case_title,

            s.public_id AS scenario_public_id,
            s.title AS scenario_title,

            u.id AS assignee_user_id,
            u.first_name,
            u.last_name,

            d.public_id AS defect_public_id,
            d.title AS defect_title,
            d.status AS defect_status

        FROM test_run_entries e

        JOIN test_runs r
            ON r.id = e.run_id

        JOIN test_cases tc
            ON tc.id = e.test_case_id
            AND tc.project_id = r.project_id

        JOIN scenarios s
            ON s.id = tc.scenario_id
            AND s.project_id = r.project_id

        LEFT JOIN users u
            ON u.id = e.assignee_id

        LEFT JOIN defects d
            ON d.id = e.blocked_defect_id
            AND d.project_id = r.project_id

        WHERE r.project_id = ?
        AND e.run_id = ?

        ORDER BY tc.public_id ASC
    ");

    $stmt->execute([$projectId, $runId]);

    $entries = [];

    foreach ($stmt->fetchAll() as $row) {

        $assignee = null;

        if ($row["assignee_user_id"] !== null) {

            $assignee = [
                "id" => (string) $row["assignee_user_id"],
                "name" => trim(
                    $row["first_name"] . " " .
                    $row["last_name"]
                )
            ];
        }

        $blocked = null;
        $readyToRunAgain = false;

        if ($row["result"] === "blocked") {

            $defect = null;

            if ($row["defect_public_id"] !== null) {

                $defect = [
                    "id" => $row["defect_public_id"],
                    "title" => $row["defect_title"],
                    "status" => $row["defect_status"]
                ];
            }

            $blocked = [
                "step" => $row["blocked_step"] !== null
                    ? (int) $row["blocked_step"]
                    : null,

                "reason" => $row["blocked_reason"],
                "details" => $row["blocked_details"] ?? "",
                "defect" => $defect
            ];

            $readyToRunAgain =
                $row["blocked_reason"] === "blocked-by-defect"
                && $row["defect_status"] === "closed";
        }

        $entries[] = [
            "testCase" => [
                "id" => $row["test_case_public_id"],
                "title" => $row["test_case_title"]
            ],

            "scenario" => [
                "id" => $row["scenario_public_id"],
                "title" => $row["scenario_title"]
            ],

            "assignee" => $assignee,
            "result" => $row["result"],
            "blocked" => $blocked,
            "readyToRunAgain" => $readyToRunAgain
        ];
    }

    return $entries;
}

function run_full($pdo, $projectId, $runNumber)
{
    $stmt = $pdo->prepare(
        run_summary_sql() . "
            WHERE r.project_id = ?
            AND r.run_number = ?
            LIMIT 1
        "
    );

    $stmt->execute([$projectId, $runNumber]);

    $row = $stmt->fetch();

    if (!$row) {
        return null;
    }

    $run = run_summary($row);

    $run["entries"] = run_entries(
        $pdo,
        $projectId,
        $row["id"]
    );

    return $run;
}
function run_project_environments($pdo, $projectId)
{
    require_once __DIR__
        . "/../projects/settings-helpers.php";

    return project_environments(
        $pdo,
        $projectId
    );
}


function run_test_detail(
    $pdo,
    $projectId,
    $runNumber,
    $testCaseId
) {
    $stmt = $pdo->prepare("
        SELECT
            e.*,
            r.id AS internal_run_id,
            r.run_number,
            r.name AS run_name,
            r.environment AS run_environment,

            tc.public_id AS test_case_public_id,
            tc.title AS test_case_title,
            tc.precondition,
            tc.test_data,
            tc.steps AS test_case_steps,

            s.public_id AS scenario_public_id,
            s.title AS scenario_title,

            req.public_id AS requirement_public_id,
            req.title AS requirement_title,

            a.id AS assignee_user_id,
            a.first_name AS assignee_first_name,
            a.last_name AS assignee_last_name,

            recorder.id AS recorder_user_id,
            recorder.first_name AS recorder_first_name,
            recorder.last_name AS recorder_last_name,

            bd.public_id AS blocked_defect_public_id,
            bd.title AS blocked_defect_title,
            bd.status AS blocked_defect_status

        FROM test_run_entries e

        JOIN test_runs r
            ON r.id = e.run_id

        JOIN test_cases tc
            ON tc.id = e.test_case_id
            AND tc.project_id = r.project_id

        JOIN scenarios s
            ON s.id = tc.scenario_id
            AND s.project_id = r.project_id

        JOIN specifications req
            ON req.id = s.requirement_id
            AND req.project_id = r.project_id

        LEFT JOIN users a
            ON a.id = e.assignee_id

        LEFT JOIN users recorder
            ON recorder.id = e.recorded_by

        LEFT JOIN defects bd
            ON bd.id = e.blocked_defect_id
            AND bd.project_id = r.project_id

        WHERE r.project_id = ?
        AND r.run_number = ?
        AND tc.public_id = ?

        LIMIT 1
    ");

    $stmt->execute([
        $projectId,
        $runNumber,
        $testCaseId
    ]);

    $row = $stmt->fetch();

    if (!$row) {
        return null;
    }

    // Assignee.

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

    // Person who recorded the result.

    $recordedBy = null;

    if ($row["recorder_user_id"] !== null) {

        $recordedBy = [
            "id" => (string) $row["recorder_user_id"],
            "name" => trim(
                $row["recorder_first_name"] . " " .
                $row["recorder_last_name"]
            )
        ];
    }

    // Blocked result information.

    $blocked = null;

    if ($row["result"] === "blocked") {

        $blockedDefect = null;

        if ($row["blocked_defect_public_id"] !== null) {

            $blockedDefect = [
                "id" => $row["blocked_defect_public_id"],
                "title" => $row["blocked_defect_title"],
                "status" => $row["blocked_defect_status"]
            ];
        }

        $blocked = [
            "step" => $row["blocked_step"] !== null
                ? (int) $row["blocked_step"]
                : null,

            "reason" => $row["blocked_reason"],
            "details" => $row["blocked_details"],
            "defect" => $blockedDefect
        ];
    }
    

    // Defect reported from this test in this run.

    $stmt = $pdo->prepare("
        SELECT public_id, title, status
        FROM defects
        WHERE project_id = ?
        AND source_run_id = ?
        AND source_test_case_id = ?
        ORDER BY reported_at DESC, id DESC
        LIMIT 1
    ");

    $stmt->execute([
        $projectId,
        $row["internal_run_id"],
        $row["test_case_id"]
    ]);

    $defectRow = $stmt->fetch();

    $defect = $defectRow
        ? [
            "id" => $defectRow["public_id"],
            "title" => $defectRow["title"],
            "status" => $defectRow["status"]
        ]
        : null;

    // Available environments.

    $environment = $row["environment"]
        ?? $row["run_environment"];

    $environments = run_project_environments(
        $pdo,
        $projectId
    );

    if (!in_array($environment, $environments, true)) {
        $environments[] = $environment;
    }

    return [

        "run" => [
            "number" => (int) $row["run_number"],
            "name" => $row["run_name"],
            "environment" => $row["run_environment"]
        ],

        "testCase" => [
            "id" => $row["test_case_public_id"],
            "title" => $row["test_case_title"],
            "precondition" => $row["precondition"],

            "testData" => json_decode(
                $row["test_data"] ?? "[]",
                true
            ) ?? [],

            "steps" => json_decode(
                $row["test_case_steps"],
                true
            ) ?? []
        ],

        "scenario" => [
            "id" => $row["scenario_public_id"],
            "title" => $row["scenario_title"]
        ],

        "requirement" => [
            "id" => $row["requirement_public_id"],
            "title" => $row["requirement_title"]
        ],

        "assignee" => $assignee,

        "result" => $row["result"],

        "environment" => $environment,

        "steps" => json_decode(
            $row["step_results"] ?? "[]",
            true
        ) ?? [],

        "blocked" => $blocked,

        "defect" => $defect,

        "environments" => $environments,

        "recordedBy" => $recordedBy,

        "recordedAt" => run_utc_date(
            $row["recorded_at"]
        )
    ];
}