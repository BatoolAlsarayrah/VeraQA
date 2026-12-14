<?php

function scenario_summary_sql() {

    return "SELECT
                s.*,
                r.public_id AS requirement_public_id,
                r.title AS requirement_title
            FROM scenarios s
            JOIN specifications r
                ON r.id = s.requirement_id
                AND r.project_id = s.project_id";
}

function scenario_utc_date($value) {

    if ($value === null) {
        return null;
    }

    $date = new DateTime(
        $value,
        new DateTimeZone("Asia/Amman")
    );

    $date->setTimezone(
        new DateTimeZone("UTC")
    );

    return $date->format("Y-m-d\TH:i:s.v\Z");
}

function scenario_test_cases(
    $pdo,
    $projectId,
    $scenarioId,
    $includeDetails = false
) {
    $stmt = $pdo->prepare("
        SELECT id, public_id, title, status
        FROM test_cases
        WHERE project_id = ?
        AND scenario_id = ?
        ORDER BY public_id ASC
    ");

    $stmt->execute([$projectId, $scenarioId]);

    $items = [];

    foreach ($stmt->fetchAll() as $row) {

        $runStmt = $pdo->prepare("
            SELECT
                tr.run_number,
                e.result,
                e.step_results,
                e.blocked_step
            FROM test_run_entries e
            JOIN test_runs tr ON tr.id = e.run_id
            WHERE e.test_case_id = ?
            AND tr.project_id = ?
            AND e.recorded_at IS NOT NULL
            AND e.result <> 'not-run'
            ORDER BY e.recorded_at DESC, e.id DESC
            LIMIT 1
        ");

        $runStmt->execute([
            $row["id"],
            $projectId
        ]);

        $lastRun = $runStmt->fetch();

        $item = [
            "id" => $row["public_id"],
            "title" => $row["title"],
            "status" => $row["status"],
            "lastResult" => $lastRun
                ? $lastRun["result"]
                : "not-run"
        ];

        if ($includeDetails) {

            $item["lastRun"] = null;

            if ($lastRun) {

                $step = null;

                if ($lastRun["result"] === "failed") {

                    $stepResults = json_decode(
                        $lastRun["step_results"] ?? "[]",
                        true
                    ) ?? [];

                    foreach ($stepResults as $stepResult) {
                        if (
                            ($stepResult["result"] ?? null)
                            === "failed"
                            && isset($stepResult["n"])
                        ) {
                            $step = (int) $stepResult["n"];
                            break;
                        }
                    }

                } elseif (
                    $lastRun["result"] === "blocked"
                ) {
                    $step = $lastRun["blocked_step"] !== null
                        ? (int) $lastRun["blocked_step"]
                        : null;
                }

                $item["lastRun"] = [
                    "number" => (int) $lastRun["run_number"],
                    "step" => $step
                ];
            }

            $defectStmt = $pdo->prepare("
                SELECT public_id, title, status
                FROM defects
                WHERE project_id = ?
                AND source_test_case_id = ?
                ORDER BY public_id ASC
            ");

            $defectStmt->execute([
                $projectId,
                $row["id"]
            ]);

            $item["defects"] = [];

            foreach ($defectStmt->fetchAll() as $defect) {
                $item["defects"][] = [
                    "id" => $defect["public_id"],
                    "title" => $defect["title"],
                    "status" => $defect["status"]
                ];
            }
        }

        $items[] = $item;
    }

    return $items;
}
function scenario_summary($pdo, $row, $includeDetails = false) {

    return [
        "id" => $row["public_id"],
        "title" => $row["title"],
        "type" => $row["type"],
        "priority" => $row["priority"],
        "status" => $row["status"],
        "origin" => $row["origin"],

        "requirement" => [
            "id" => $row["requirement_public_id"],
            "title" => $row["requirement_title"]
        ],

        "testCases" => scenario_test_cases(
            $pdo,
            $row["project_id"],
            $row["id"],
            $includeDetails
)
    ];
}